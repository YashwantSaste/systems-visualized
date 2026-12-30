import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import type { BaseAlgorithm } from "../types";
import AlgorithmPage from "./AlgorithmPage";
import Sidebar from "./Sidebar";

const DEFAULT_SIDEBAR_WIDTH = 260;
const MIN_SIDEBAR_WIDTH = 180;
const MAX_SIDEBAR_WIDTH = 480;
const SIDEBAR_WIDTH_STORAGE_KEY = "visualizer-sidebar-width";

const clampSidebarWidth = (width: number): number =>
  Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, Math.round(width)));

const loadStoredSidebarWidth = (): number => {
  try {
    const raw = localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY);
    if (!raw) return DEFAULT_SIDEBAR_WIDTH;
    const parsed = Number(raw);
    return Number.isFinite(parsed)
      ? clampSidebarWidth(parsed)
      : DEFAULT_SIDEBAR_WIDTH;
  } catch {
    return DEFAULT_SIDEBAR_WIDTH;
  }
};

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
  const [sidebarWidth, setSidebarWidth] = useState<number>(
    loadStoredSidebarWidth,
  );
  const [isResizing, setIsResizing] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleHashChange = (): void => {
      setAlgorithmId(parseAlgorithmIdFromHash());
      scrollTo(0, 0);
    };
    addEventListener("hashchange", handleHashChange);
    return () => removeEventListener("hashchange", handleHashChange);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(sidebarWidth));
    } catch {
      // Ignore storage errors (e.g. private browsing).
    }
  }, [sidebarWidth]);

  const handleResizeStart = (
    event: ReactPointerEvent<HTMLDivElement>,
  ): void => {
    if (event.button !== 0 || !shellRef.current) return;
    event.preventDefault();
    const shellLeft = shellRef.current.getBoundingClientRect().left;
    const previousUserSelect = document.body.style.userSelect;
    document.body.style.userSelect = "none";
    setIsResizing(true);

    const handlePointerMove = (moveEvent: globalThis.PointerEvent): void => {
      setSidebarWidth(clampSidebarWidth(moveEvent.clientX - shellLeft));
    };

    const handlePointerUp = (): void => {
      document.body.style.userSelect = previousUserSelect;
      setIsResizing(false);
      removeEventListener("pointermove", handlePointerMove);
      removeEventListener("pointerup", handlePointerUp);
    };

    addEventListener("pointermove", handlePointerMove);
    addEventListener("pointerup", handlePointerUp);
  };

  const currentAlgorithm =
    algorithms.find((algorithm) => algorithm.id === algorithmId) ??
    algorithms[0];

  if (!currentAlgorithm) return null;

  const shellStyle = {
    "--sidebar-width": `${sidebarWidth}px`,
  } as CSSProperties;

  return (
    <div
      ref={shellRef}
      style={shellStyle}
      className="visualizer-shell relative grid min-h-screen"
      data-sidebar-collapsed={!sidebarOpen}
    >
      <Sidebar
        algorithms={algorithms}
        activeAlgorithmId={currentAlgorithm.id}
        title={sidebarTitle}
        collapsed={!sidebarOpen}
        onToggle={() => setSidebarOpen((open) => !open)}
      />
      {sidebarOpen && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize concepts sidebar"
          aria-valuemin={MIN_SIDEBAR_WIDTH}
          aria-valuemax={MAX_SIDEBAR_WIDTH}
          aria-valuenow={sidebarWidth}
          tabIndex={0}
          title="Drag to resize sidebar (double-click to reset)"
          onPointerDown={handleResizeStart}
          onDoubleClick={() => setSidebarWidth(DEFAULT_SIDEBAR_WIDTH)}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") {
              event.preventDefault();
              setSidebarWidth((width) => clampSidebarWidth(width - 16));
            } else if (event.key === "ArrowRight") {
              event.preventDefault();
              setSidebarWidth((width) => clampSidebarWidth(width + 16));
            }
          }}
          style={{ left: `${sidebarWidth - 3}px` }}
          className={`hover:bg-ring/50 focus-visible:bg-ring absolute inset-y-0 z-20 hidden w-1.5 cursor-col-resize transition-colors focus-visible:outline-none lg:block ${
            isResizing ? "bg-ring" : ""
          }`}
        />
      )}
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
