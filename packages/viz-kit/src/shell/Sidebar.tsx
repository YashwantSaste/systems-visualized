import { cn } from "../lib/utils";
import type { BaseAlgorithm } from "../types";

export default function Sidebar<T extends BaseAlgorithm>({
  algorithms,
  activeAlgorithmId,
  title,
}: {
  algorithms: readonly T[];
  activeAlgorithmId: string;
  title: string;
}) {
  return (
    <nav
      aria-label="Algorithms"
      className="border-border bg-card p-4 max-lg:border-b lg:sticky lg:top-0 lg:h-screen lg:overflow-auto lg:border-r"
    >
      <h1 className="mb-3 text-lg font-semibold">{title}</h1>
      {algorithms.map((algorithm) => {
        const isActive = algorithm.id === activeAlgorithmId;
        return (
          <a
            key={algorithm.id}
            href={`#/${algorithm.id}`}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "hover:bg-muted flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-sm",
              isActive && "bg-muted font-semibold",
            )}
          >
            {algorithm.name}
            <small className="text-muted-foreground">{algorithm.type}</small>
          </a>
        );
      })}
    </nav>
  );
}
