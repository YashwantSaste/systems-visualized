import type {
  BaseAlgorithm,
  DiagramSpec,
} from "@systems-visualized/visualizer-core";
import type { ProxyScenario } from "./simulation/types";

export type ProxySceneId =
  "forward-proxy" | "reverse-proxy" | "forward-vs-reverse";

/** A page is either an interactive playground or a fixed walkthrough. */
export type ProxyScene = BaseAlgorithm & { readonly id: ProxySceneId } & (
    | { readonly view: "playground"; readonly scenario: ProxyScenario }
    | { readonly view: "walkthrough"; readonly diagram: DiagramSpec }
  );
