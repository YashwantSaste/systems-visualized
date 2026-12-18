import { AlgorithmShell, StepDiagram } from "@systems-visualized/visualizer-core";
import { DOCKER_SCENES } from "./data/dockerScenes";
import type { DockerScene } from "./types";

export default function App() {
  return (
    <AlgorithmShell<DockerScene>
      algorithms={DOCKER_SCENES}
      sidebarTitle="Docker concepts"
      renderSimulator={(scene) => <StepDiagram spec={scene.diagram} />}
    />
  );
}
