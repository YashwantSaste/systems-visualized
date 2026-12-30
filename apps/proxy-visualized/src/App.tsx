import { AlgorithmShell, StepDiagram } from "@systems-visualized/visualizer-core";
import ProxyPlayground from "./components/ProxyPlayground";
import { PROXY_SCENES } from "./data/proxyScenes";
import type { ProxyScene } from "./types";

export default function App() {
  return (
    <AlgorithmShell<ProxyScene>
      algorithms={PROXY_SCENES}
      sidebarTitle="Proxy concepts"
      renderSimulator={(scene) =>
        scene.view === "playground" ? (
          <ProxyPlayground key={scene.id} scenario={scene.scenario} />
        ) : (
          <StepDiagram spec={scene.diagram} />
        )
      }
    />
  );
}
