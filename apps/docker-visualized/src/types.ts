import type {
  BaseAlgorithm,
  DiagramSpec,
} from "@systems-visualized/visualizer-core";

export type DockerSceneId =
  | "container-vs-vm"
  | "docker-architecture"
  | "docker-run"
  | "image-layers"
  | "container-lifecycle";

/** One Docker concept, with the diagram that walks through it. */
export interface DockerScene extends BaseAlgorithm {
  readonly id: DockerSceneId;
  readonly diagram: DiagramSpec;
}
