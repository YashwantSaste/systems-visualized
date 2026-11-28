export type RateLimiterAlgorithmId =
  | "token-bucket"
  | "leaky-bucket"
  | "fixed-window"
  | "sliding-window-log"
  | "sliding-window-counter";

/** Descriptive content and metadata for one rate limiting algorithm. */
export interface RateLimiterAlgorithm {
  readonly id: RateLimiterAlgorithmId;
  readonly name: string;
  readonly type: string;
  readonly tagline: string;
  readonly description: string;
  readonly howItWorks: readonly string[];
  readonly strengths: readonly string[];
  readonly weaknesses: readonly string[];
  readonly whenToUse: string;
  readonly tuningNotes: string;
  readonly complexity: string;
  readonly pseudocode?: string;
}
