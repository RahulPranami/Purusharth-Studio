import { MockRepository } from "./mockRepository";
import type { StorageAdapter, StudioRepository } from "./repository";
import {
  SyntheticSqlRepository,
  type SyntheticSqlState,
} from "./syntheticSqlRepository";

export type RepositoryMode = "mock" | "synthetic-sql";

export interface CreateStudioRepositoryOptions {
  mode?: RepositoryMode;
  storage?: StorageAdapter;
  syntheticState?: SyntheticSqlState;
}

/**
 * Non-live repository factory. Defaults to `MockRepository` so existing
 * Web and Mobile behaviour stays unchanged until live backend cutover.
 */
export function createStudioRepository(
  options: CreateStudioRepositoryOptions = {}
): StudioRepository {
  const mode = options.mode ?? "mock";
  if (mode === "synthetic-sql") {
    if (!options.syntheticState) {
      throw new Error(
        "syntheticState is required when creating a synthetic-sql repository."
      );
    }
    return new SyntheticSqlRepository(options.syntheticState);
  }
  return new MockRepository(options.storage);
}
