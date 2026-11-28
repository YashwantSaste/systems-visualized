import type { BaseAlgorithm } from "@systems-visualized/visualizer-core";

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
export interface LoadBalancerAlgorithm extends BaseAlgorithm {
  readonly id: LoadBalancerAlgorithmId;
  /** Whether the algorithm takes server weights into account. */
  readonly usesWeights: boolean;
}
