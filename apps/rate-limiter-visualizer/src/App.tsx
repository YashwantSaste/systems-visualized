import { AlgorithmShell } from "@systems-visualized/visualizer-core";
import { RATE_LIMITING_ALGORITHMS } from "./data/rateLimitingAlgorithms";
import RateLimiterSimulator from "./components/RateLimiterSimulator";
import type { RateLimiterAlgorithm } from "./types";

export default function App() {
  return (
    <AlgorithmShell<RateLimiterAlgorithm>
      algorithms={RATE_LIMITING_ALGORITHMS}
      sidebarTitle="Rate limiting algorithms"
      renderSimulator={(algorithm) => <RateLimiterSimulator algorithm={algorithm} />}
    />
  );
}
