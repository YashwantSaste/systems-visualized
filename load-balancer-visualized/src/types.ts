export type LoadBalancerAlgorithmId =
  | "round-robin"
  | "weighted-round-robin"
  | "random"
  | "power-of-two-choices"
  | "least-connections"
  | "weighted-least-connections"
  | "least-response-time"
  | "ip-hash"
  | "consistent-hashing";

/** Descriptive content and metadata for one load balancing algorithm. */
export interface LoadBalancerAlgorithm {
  readonly id: LoadBalancerAlgorithmId;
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
  /** Whether the algorithm takes server weights into account. */
  readonly usesWeights: boolean;
}
