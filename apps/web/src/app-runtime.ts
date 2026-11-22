import {
  ContentPackRepository,
  EvaluationCacheRepository,
} from "@4ecb/browser-storage";
import type {
  ContentPack,
  ContentPackDecodeProgress,
} from "@4ecb/content-pack";
import type { CharacterBuild } from "@4ecb/character-domain";
import type {
  EvaluatedCharacter,
  EvaluationInput,
  ProfileMigrationPreview,
} from "@4ecb/rules-engine";
import { RULES_EVALUATION_CACHE_VERSION } from "@4ecb/rules-engine";

import {
  evaluationAbortedError,
  RulesWorkerClient,
  type RulesProgressListener,
} from "./rules-client";
import type { ProfileMigrationPreviewProgress } from "./rules-worker-messages";
import { recordLoadDuration } from "./load-performance";

export interface RulesRuntimeClient {
  initialize(packId: string, contentDigest?: string): Promise<void>;
  /** Aborting `signal` says this caller no longer needs the result; it
   *  rejects with an AbortError. */
  evaluate(
    input: EvaluationInput,
    signal?: AbortSignal,
  ): Promise<EvaluatedCharacter>;
  previewProfileMigration(
    build: CharacterBuild,
    targetPackId: string,
    sourcePackId?: string,
    sourceContentDigest?: string,
    onProgress?: (progress: ProfileMigrationPreviewProgress) => void,
  ): Promise<ProfileMigrationPreview>;
  /** Optional: clients that can't report progress just show no percentage. */
  subscribeProgress?(listener: RulesProgressListener): () => void;
  /**
   * Optional: evaluates `input` in the worker in the background, ignoring
   * cached results, so its per-level snapshots are ready before the first
   * edit (a persistent-cache hit leaves the worker cold).
   */
  warm?(input: EvaluationInput): void;
  terminate(reason?: string): void;
}

interface RulesEntry {
  readonly client: RulesRuntimeClient;
  readonly ready: Promise<RulesRuntimeClient>;
  used: number;
}

export interface EvaluationCacheStore {
  get(
    key: string,
    engineVersion: string,
    profileRevision: string,
  ): Promise<unknown | undefined>;
  put(
    key: string,
    engineVersion: string,
    profileRevision: string,
    result: unknown,
  ): Promise<void>;
  delete(key: string): Promise<void>;
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isEvaluatedCharacter(
  value: unknown,
  input: EvaluationInput,
): value is EvaluatedCharacter {
  if (value === null || typeof value !== "object") return false;
  const candidate = value as Partial<EvaluatedCharacter>;
  return (
    candidate.level === input.level &&
    typeof candidate.converged === "boolean" &&
    typeof candidate.iterations === "number" &&
    typeof candidate.complete === "boolean" &&
    typeof candidate.legal === "boolean" &&
    Array.isArray(candidate.occurrences) &&
    Array.isArray(candidate.activeDefinitionIds) &&
    Array.isArray(candidate.activeDefinitions) &&
    Array.isArray(candidate.choices) &&
    isRecord(candidate.stats) &&
    isRecord(candidate.textStrings) &&
    Array.isArray(candidate.overlays) &&
    Array.isArray(candidate.powers) &&
    (input.includePowers !== false || candidate.powers.length === 0) &&
    Array.isArray(candidate.suggestions) &&
    Array.isArray(candidate.diagnostics)
  );
}

function serializeEvaluationInput(input: EvaluationInput): string {
  return JSON.stringify({
    level: input.level,
    baseAbilities: input.baseAbilities,
    occurrences: input.occurrences,
    inventory: input.inventory,
    textStrings: input.textStrings,
    localEntities: input.localEntities,
    sourceEntitlements: input.sourceEntitlements,
    candidateDetailLevels: input.candidateDetailLevels,
    candidateDetailReplacementChoiceIds:
      input.candidateDetailReplacementChoiceIds,
    // Omitted has always meant true. Canonicalize those equivalent requests.
    includePowers: input.includePowers !== false,
  });
}

function isPersistentEvaluation(input: EvaluationInput): boolean {
  // Exhaustive compatibility evaluations can contain very large candidate
  // catalogs. Product screens explicitly scope candidates and are safe to
  // retain in the bounded disposable cache.
  return input.candidateDetailLevels !== undefined;
}

async function evaluationDigest(
  profileRevision: string,
  serializedInput: string,
): Promise<string> {
  const payload = new TextEncoder().encode(
    `${RULES_EVALUATION_CACHE_VERSION}\0${profileRevision}\0${serializedInput}`,
  );
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", payload));
  return [...digest]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
}

interface MemoizedEvaluation {
  readonly result: Promise<EvaluatedCharacter>;
  readonly controller: AbortController;
  /** Callers still waiting that may abort; Infinity once one never will. */
  waiting: number;
  settled: boolean;
}

class MemoizedRulesClient implements RulesRuntimeClient {
  readonly #delegate: RulesRuntimeClient;
  readonly #persistentCache: EvaluationCacheStore;
  readonly #evaluations = new Map<string, MemoizedEvaluation>();
  #profileRevision: string | undefined;

  constructor(
    delegate: RulesRuntimeClient,
    persistentCache: EvaluationCacheStore,
  ) {
    this.#delegate = delegate;
    this.#persistentCache = persistentCache;
  }

  initialize(packId: string, contentDigest?: string): Promise<void> {
    this.#profileRevision =
      contentDigest === undefined ? undefined : `${packId}\0${contentDigest}`;
    return this.#delegate.initialize(packId, contentDigest);
  }

  subscribeProgress(listener: RulesProgressListener): () => void {
    return this.#delegate.subscribeProgress?.(listener) ?? (() => undefined);
  }

  warm(input: EvaluationInput): void {
    // Only the nested level snapshots are wanted, not candidate catalogs.
    this.#delegate
      .evaluate({
        ...input,
        candidateDetailLevels: [],
        candidateDetailReplacementChoiceIds: [],
        includePowers: false,
      })
      .catch(() => undefined);
  }

  /**
   * Identical requests share one evaluation, which is cancelled only when
   * every caller waiting on it has aborted (a caller without a signal keeps
   * it alive).
   */
  evaluate(
    input: EvaluationInput,
    signal?: AbortSignal,
  ): Promise<EvaluatedCharacter> {
    if (signal?.aborted === true)
      return Promise.reject(evaluationAbortedError());
    const serializedInput = serializeEvaluationInput(input);
    let entry = this.#evaluations.get(serializedInput);
    if (entry !== undefined) {
      this.#evaluations.delete(serializedInput);
      this.#evaluations.set(serializedInput, entry);
    } else {
      const controller = new AbortController();
      const created: MemoizedEvaluation = {
        controller,
        waiting: 0,
        settled: false,
        result: this.#evaluatePersistent(
          input,
          serializedInput,
          controller.signal,
        ).then(
          (result) => {
            created.settled = true;
            return result;
          },
          (error: unknown) => {
            created.settled = true;
            if (this.#evaluations.get(serializedInput) === created)
              this.#evaluations.delete(serializedInput);
            throw error;
          },
        ),
      };
      entry = created;
      this.#evaluations.set(serializedInput, entry);
      while (this.#evaluations.size > 32)
        this.#evaluations.delete(
          this.#evaluations.keys().next().value as string,
        );
    }
    if (signal === undefined) {
      entry.waiting = Infinity;
      return entry.result;
    }
    const shared = entry;
    shared.waiting += 1;
    return new Promise((resolve, reject) => {
      const abort = () => {
        reject(evaluationAbortedError());
        shared.waiting -= 1;
        if (shared.waiting > 0 || shared.settled) return;
        if (this.#evaluations.get(serializedInput) === shared)
          this.#evaluations.delete(serializedInput);
        shared.controller.abort();
      };
      signal.addEventListener("abort", abort, { once: true });
      void shared.result
        .then(resolve, reject)
        .finally(() => signal.removeEventListener("abort", abort));
    });
  }

  async #evaluatePersistent(
    input: EvaluationInput,
    serializedInput: string,
    signal: AbortSignal,
  ): Promise<EvaluatedCharacter> {
    const startedAt = performance.now();
    const profileRevision = this.#profileRevision;
    if (profileRevision !== undefined && isPersistentEvaluation(input)) {
      let persistentKey: string | undefined;
      try {
        persistentKey = await evaluationDigest(
          profileRevision,
          serializedInput,
        );
        const cached = await this.#persistentCache.get(
          persistentKey,
          RULES_EVALUATION_CACHE_VERSION,
          profileRevision,
        );
        if (isEvaluatedCharacter(cached, input)) {
          recordLoadDuration("rules-evaluation", startedAt, {
            source: "persistent-cache",
            level: input.level,
          });
          return cached;
        }
        if (cached !== undefined)
          await this.#persistentCache
            .delete(persistentKey)
            .catch(() => undefined);
      } catch {
        // Derived storage and hashing are optional. Evaluation remains canonical.
      }
      const evaluated = await this.#delegate.evaluate(input, signal);
      recordLoadDuration("rules-evaluation", startedAt, {
        source: "worker",
        level: input.level,
      });
      if (persistentKey !== undefined)
        void this.#persistentCache
          .put(
            persistentKey,
            RULES_EVALUATION_CACHE_VERSION,
            profileRevision,
            evaluated,
          )
          .catch(() => undefined);
      return evaluated;
    }
    const evaluated = await this.#delegate.evaluate(input, signal);
    recordLoadDuration("rules-evaluation", startedAt, {
      source: "worker-no-persistent-cache",
      level: input.level,
    });
    return evaluated;
  }

  previewProfileMigration(
    build: CharacterBuild,
    targetPackId: string,
    sourcePackId?: string,
    sourceContentDigest?: string,
    onProgress?: (progress: ProfileMigrationPreviewProgress) => void,
  ): Promise<ProfileMigrationPreview> {
    return this.#delegate.previewProfileMigration(
      build,
      targetPackId,
      sourcePackId,
      sourceContentDigest,
      onProgress,
    );
  }

  terminate(reason?: string): void {
    this.#evaluations.clear();
    this.#delegate.terminate(reason);
  }
}

export interface AppContentRuntimeOptions {
  readonly loadPack?: (
    packId: string,
    onProgress?: (progress: ContentPackDecodeProgress) => void,
  ) => Promise<ContentPack | undefined>;
  readonly createRulesClient?: () => RulesRuntimeClient;
  readonly evaluationCache?: EvaluationCacheStore;
  readonly retainedPackCount?: number;
}

/**
 * Owns immutable content-derived state for the lifetime of the SPA document.
 * Route components borrow these objects; they do not own or terminate them.
 */
export class AppContentRuntime {
  readonly #loadPack: (
    packId: string,
    onProgress?: (progress: ContentPackDecodeProgress) => void,
  ) => Promise<ContentPack | undefined>;
  readonly #createRulesClient: () => RulesRuntimeClient;
  readonly #retainedPackCount: number;
  readonly #evaluationCache: EvaluationCacheStore;
  readonly #packs = new Map<
    string,
    { ready: Promise<ContentPack | undefined>; used: number }
  >();
  readonly #rules = new Map<string, RulesEntry>();
  // Decode progress of packs still loading, for loading screens.
  readonly #packProgress = new Map<string, ContentPackDecodeProgress>();
  readonly #packProgressListeners = new Map<
    string,
    Set<(progress: ContentPackDecodeProgress) => void>
  >();
  #clock = 0;

  constructor(options: AppContentRuntimeOptions = {}) {
    const repository = new ContentPackRepository();
    this.#loadPack =
      options.loadPack ??
      ((packId, onProgress) =>
        repository.get(packId, onProgress === undefined ? {} : { onProgress }));
    this.#createRulesClient =
      options.createRulesClient ?? (() => new RulesWorkerClient());
    this.#evaluationCache =
      options.evaluationCache ?? new EvaluationCacheRepository();
    this.#retainedPackCount = options.retainedPackCount ?? 2;
  }

  getPack(packId: string): Promise<ContentPack | undefined> {
    const existing = this.#packs.get(packId);
    if (existing !== undefined) {
      existing.used = ++this.#clock;
      return existing.ready;
    }
    const startedAt = performance.now();
    const entry = {
      ready: this.#loadPack(packId, (progress) => {
        this.#packProgress.set(packId, progress);
        for (const listener of this.#packProgressListeners.get(packId) ?? [])
          listener(progress);
      })
        .finally(() => this.#packProgress.delete(packId))
        .then((pack) => {
          recordLoadDuration("content-pack-ready", startedAt, {
            packId,
            source: "storage",
            recordCount: pack?.entities.length ?? 0,
          });
          // A missing pack may be installed or recomposed later
          // (`ensureBoundProfilePack`); only found packs are retained.
          if (pack === undefined && this.#packs.get(packId) === entry)
            this.#packs.delete(packId);
          return pack;
        })
        .catch((error: unknown) => {
          this.#packs.delete(packId);
          throw error;
        }),
      used: ++this.#clock,
    };
    this.#packs.set(packId, entry);
    this.#evictOldest(this.#packs);
    return entry.ready;
  }

  /** Byte progress of a pack being decoded; replays the latest on subscribe. */
  subscribePackProgress(
    packId: string,
    listener: (progress: ContentPackDecodeProgress) => void,
  ): () => void {
    let listeners = this.#packProgressListeners.get(packId);
    if (listeners === undefined) {
      listeners = new Set();
      this.#packProgressListeners.set(packId, listeners);
    }
    listeners.add(listener);
    const current = this.#packProgress.get(packId);
    if (current !== undefined) listener(current);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) this.#packProgressListeners.delete(packId);
    };
  }

  async getRulesClient(
    packId: string,
    contentDigest?: string,
  ): Promise<RulesRuntimeClient> {
    const key = `${packId}\0${contentDigest ?? ""}`;
    let entry = this.#rules.get(key);
    if (entry === undefined) {
      const startedAt = performance.now();
      const client = new MemoizedRulesClient(
        this.#createRulesClient(),
        this.#evaluationCache,
      );
      entry = {
        client,
        ready: client
          .initialize(packId, contentDigest)
          .then(() => {
            recordLoadDuration("rules-worker-ready", startedAt, {
              packId,
            });
            return client;
          })
          .catch((error: unknown) => {
            this.#rules.delete(key);
            client.terminate("Rules initialization failed");
            throw error;
          }),
        used: ++this.#clock,
      };
      this.#rules.set(key, entry);
      this.#evictOldest(this.#rules, (discarded) =>
        discarded.client.terminate("Cached rules profile evicted"),
      );
    } else {
      entry.used = ++this.#clock;
    }
    return entry.ready;
  }

  clear(): void {
    for (const entry of this.#rules.values())
      entry.client.terminate("Content runtime cleared");
    this.#packs.clear();
    this.#rules.clear();
  }

  #evictOldest<T extends { used: number }>(
    cache: Map<string, T>,
    dispose?: (entry: T) => void,
  ): void {
    while (cache.size > this.#retainedPackCount) {
      const oldest = [...cache].reduce((left, right) =>
        left[1].used <= right[1].used ? left : right,
      );
      cache.delete(oldest[0]);
      dispose?.(oldest[1]);
    }
  }
}

export const appContentRuntime = new AppContentRuntime();
