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
        "border-border bg-card p-3 transition-[width] duration-200 max-lg:border-b lg:sticky lg:top-0 lg:h-screen lg:overflow-auto lg:border-r",
        collapsed ? "lg:w-14" : "lg:w-[260px]",
      )}
    >
      <div
        className={cn(
          "mb-3 flex min-h-8 items-center",
          collapsed ? "justify-center" : "justify-between gap-2",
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
          className="hover:bg-muted flex size-8 shrink-0 items-center justify-center rounded-md transition-colors"
        >
          {collapsed ? (
            <PanelLeftOpen className="size-4" />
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
