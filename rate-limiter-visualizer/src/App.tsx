import { useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import AlgorithmPage from "./components/AlgorithmPage";
import { RATE_LIMITING_ALGORITHMS } from "./data/rateLimitingAlgorithms";
import type { RateLimiterAlgorithm } from "./types";

/** Parse "#/<algorithm-id>" from the URL hash. */
const parseAlgorithmIdFromHash = (): string =>
  location.hash.split("/")[1] ?? "";

/** Resolve a hash to a known algorithm, falling back to the first one. */
const resolveAlgorithm = (algorithmId: string): RateLimiterAlgorithm =>
  RATE_LIMITING_ALGORITHMS.find((algorithm) => algorithm.id === algorithmId) ??
  RATE_LIMITING_ALGORITHMS[0];

export default function App() {
  const [algorithmId, setAlgorithmId] = useState<string>(
    parseAlgorithmIdFromHash,
  );

  useEffect(() => {
    const handleHashChange = (): void => {
      setAlgorithmId(parseAlgorithmIdFromHash());
      scrollTo(0, 0);
    };
    addEventListener("hashchange", handleHashChange);
    return () => removeEventListener("hashchange", handleHashChange);
  }, []);

  const currentAlgorithm = resolveAlgorithm(algorithmId);

  return (
    <div className="grid min-h-screen lg:grid-cols-[260px_minmax(0,1fr)]">
      <Sidebar
        algorithms={RATE_LIMITING_ALGORITHMS}
        activeAlgorithmId={currentAlgorithm.id}
      />
      <main className="w-full max-w-[1100px] p-3 lg:px-6 lg:pt-5 lg:pb-12">
        <AlgorithmPage
          key={currentAlgorithm.id}
          algorithm={currentAlgorithm}
          allAlgorithms={RATE_LIMITING_ALGORITHMS}
        />
      </main>
    </div>
  );
}
