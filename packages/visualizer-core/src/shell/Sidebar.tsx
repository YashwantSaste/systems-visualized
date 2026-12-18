import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "../lib/utils";
import type { BaseAlgorithm } from "../types";

export default function Sidebar<T extends BaseAlgorithm>({
  algorithms,
  activeAlgorithmId,
  title,
  collapsed,
  onToggle,
}: {
  algorithms: readonly T[];
  activeAlgorithmId: string;
  title: string;
  collapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <nav
      aria-label="Concepts"
      className={cn(
        "border-border bg-card transition-[width,padding] duration-200 max-lg:border-b lg:sticky lg:top-0 lg:h-screen lg:overflow-auto lg:border-r",
        collapsed ? "p-1 lg:w-10" : "p-3 lg:w-[260px]",
      )}
    >
      <div
        className={cn(
          "flex items-center",
          collapsed
            ? "mb-0 min-h-7 justify-center"
            : "mb-3 min-h-8 justify-between gap-2",
        )}
      >
        {!collapsed && (
          <h1 className="min-w-0 text-lg font-semibold">{title}</h1>
        )}
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Show concepts" : "Hide concepts"}
          aria-expanded={!collapsed}
          title={collapsed ? "Show concepts" : "Hide concepts"}
          className={cn(
            "hover:bg-muted flex shrink-0 items-center justify-center rounded-md transition-colors",
            collapsed ? "size-7" : "size-8",
          )}
        >
          {collapsed ? (
            <PanelLeftOpen className="size-3.5" />
          ) : (
            <PanelLeftClose className="size-4" />
          )}
        </button>
      </div>

      {!collapsed && (
        <div className="space-y-0.5">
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
        </div>
      )}
    </nav>
  );
}
