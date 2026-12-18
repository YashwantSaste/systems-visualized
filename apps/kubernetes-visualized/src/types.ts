import type {
  BaseAlgorithm,
  DiagramSpec,
} from "@systems-visualized/visualizer-core";

export type KubernetesSceneId =
  | "cluster-overview"
  | "control-plane"
  | "worker-node"
  | "deployment-flow"
  | "self-healing";

/** One Kubernetes concept, with the diagram that walks through it. */
export interface KubernetesScene extends BaseAlgorithm {
  readonly id: KubernetesSceneId;
  readonly diagram: DiagramSpec;
}
