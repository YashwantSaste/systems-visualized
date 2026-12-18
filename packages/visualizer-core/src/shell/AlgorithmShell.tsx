import { useEffect, useState, type ReactNode } from "react";
import type { BaseAlgorithm } from "../types";
import AlgorithmPage from "./AlgorithmPage";
import Sidebar from "./Sidebar";

const parseAlgorithmIdFromHash = (): string =>
  location.hash.split("/")[1] ?? "";

export default function AlgorithmShell<T extends BaseAlgorithm>({
  algorithms,
  sidebarTitle,
  renderSimulator,
}: {
  algorithms: readonly T[];
  sidebarTitle: string;
  renderSimulator: (algorithm: T) => ReactNode;
}) {
  const [algorithmId, setAlgorithmId] = useState<string>(
    parseAlgorithmIdFromHash,
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const handleHashChange = (): void => {
      setAlgorithmId(parseAlgorithmIdFromHash());
      scrollTo(0, 0);
    };
    addEventListener("hashchange", handleHashChange);
    return () => removeEventListener("hashchange", handleHashChange);
  }, []);

  const currentAlgorithm =
    algorithms.find((algorithm) => algorithm.id === algorithmId) ??
    algorithms[0];

  if (!currentAlgorithm) return null;

  return (
    <div
      className={`grid min-h-screen ${
        sidebarOpen
          ? "lg:grid-cols-[260px_minmax(0,1fr)]"
          : "lg:grid-cols-[56px_minmax(0,1fr)]"
      }`}
    >
      <Sidebar
        algorithms={algorithms}
        activeAlgorithmId={currentAlgorithm.id}
        title={sidebarTitle}
        collapsed={!sidebarOpen}
        onToggle={() => setSidebarOpen((open) => !open)}
      />
      <main className="w-full max-w-[1100px] p-3 lg:px-6 lg:pt-5 lg:pb-12">
        <AlgorithmPage
          key={currentAlgorithm.id}
          algorithm={currentAlgorithm}
          allAlgorithms={algorithms}
          renderSimulator={renderSimulator}
        />
      </main>
    </div>
  );
}
