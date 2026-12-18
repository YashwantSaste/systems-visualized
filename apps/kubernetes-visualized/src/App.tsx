import { AlgorithmShell, StepDiagram } from "@systems-visualized/visualizer-core";
import { KUBERNETES_SCENES } from "./data/kubernetesScenes";
import type { KubernetesScene } from "./types";

export default function App() {
  return (
    <AlgorithmShell<KubernetesScene>
      algorithms={KUBERNETES_SCENES}
      sidebarTitle="Kubernetes concepts"
      renderSimulator={(scene) => <StepDiagram spec={scene.diagram} />}
    />
  );
}
