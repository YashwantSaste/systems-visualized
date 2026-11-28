import type { BaseAlgorithm } from "@systems-visualized/visualizer-core";

export type RateLimiterAlgorithmId =
  | "token-bucket"
  | "leaky-bucket"
  | "fixed-window"
  | "sliding-window-log"
  | "sliding-window-counter";

/** Descriptive content and metadata for one rate limiting algorithm. */
export interface RateLimiterAlgorithm extends BaseAlgorithm {
  readonly id: RateLimiterAlgorithmId;
}
