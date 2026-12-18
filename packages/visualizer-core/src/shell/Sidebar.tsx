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
      data-collapsed={collapsed}
      className="visualizer-sidebar border-border bg-card max-lg:border-b lg:sticky lg:top-0 lg:h-screen lg:overflow-auto lg:border-r"
    >
      <div
        className={cn(
          "flex min-w-0 items-center",
          collapsed
            ? "mb-0 min-h-7 justify-start lg:justify-center"
            : "mb-3 min-h-8 justify-between gap-3",
        )}
      >
        {!collapsed && (
          <h1 className="min-w-0 text-base font-semibold leading-snug sm:text-lg">{title}</h1>
        )}
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expand concepts menu" : "Collapse concepts menu"}
          aria-expanded={!collapsed}
          title={collapsed ? "Expand concepts menu" : "Collapse concepts menu"}
          className={cn(
            "hover:bg-muted flex shrink-0 items-center justify-center rounded-md transition-colors",
            collapsed ? "gap-2 px-2 py-2 lg:flex-col lg:px-1" : "size-8",
          )}
        >
          {collapsed ? (
            <>
              <PanelLeftOpen className="size-4" />
              <span className="text-[10px] font-medium">
                Menu
              </span>
            </>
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
