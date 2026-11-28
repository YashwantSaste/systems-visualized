import { AlgorithmShell } from "@systems-visualized/visualizer-core";
import { LOAD_BALANCING_ALGORITHMS } from "./data/loadBalancingAlgorithms";
import LoadBalancerSimulator from "./components/LoadBalancerSimulator";
import type { LoadBalancerAlgorithm } from "./types";

export default function App() {
  return (
    <AlgorithmShell<LoadBalancerAlgorithm>
      algorithms={LOAD_BALANCING_ALGORITHMS}
      sidebarTitle="Load balancing algorithms"
      renderSimulator={(algorithm) => <LoadBalancerSimulator algorithm={algorithm} />}
    />
  );
}
