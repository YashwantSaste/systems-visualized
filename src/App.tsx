import { Suspense, useEffect, useState, type MouseEvent } from "react";
import { cn } from "cn";
import {
  ArrowRight,
  Layers,
  Menu,
  PanelTopClose,
  PanelTopOpen,
  X,
} from "lucide-react";
import CardThumbnail from "./components/CardThumbnail";
import VisualizerErrorBoundary from "./components/VisualizerErrorBoundary";
import {
  VISUALIZERS,
  findVisualizer,
  type VisualizerEntry,
} from "./lib/registry";

const PROJECT_PARAM = "project";

function parseProjectFromLocation(): string {
  return new URLSearchParams(location.search).get(PROJECT_PARAM) ?? "";
}

function buildProjectUrl(projectId: string | null): string {
  const params = new URLSearchParams(location.search);
  if (projectId) {
    params.set(PROJECT_PARAM, projectId);
  } else {
    params.delete(PROJECT_PARAM);
  }
  const query = params.toString();
  return query ? `${location.pathname}?${query}` : location.pathname;
}

function isModifiedClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    event.button !== 0
  );
}

const REPO_URL = "https://github.com/YashwantSaste/systems-visualized";

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

function OverviewPage({
  missingProjectId,
  onSelectProject,
}: {
  missingProjectId: string;
  onSelectProject: (projectId: string) => void;
}) {
  return (
    <main className="w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header className="mb-6 w-full">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Systems Visualized
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm sm:text-base">
          See how common system design algorithms work. Pick a topic below to
          try the live demo and read the notes.
        </p>
      </header>

      {missingProjectId && (
        <div
          role="status"
          className="border-destructive/40 bg-card text-sm mb-6 rounded-lg border px-4 py-3"
        >
          No visualizer found for{" "}
          <code className="bg-muted rounded px-1.5 py-0.5 font-mono text-xs">
            {missingProjectId}
          </code>
          . Choose one of the available visualizers below.
        </div>
      )}

      {VISUALIZERS.length === 0 ? (
        <div className="border-border bg-card rounded-xl border p-6 text-sm">
          No visualizer apps found under{" "}
          <code className="bg-muted rounded px-1.5 py-0.5 font-mono text-xs">
            apps/*/src/App.tsx
          </code>
          .
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {VISUALIZERS.map((entry) => (
            <a
              key={entry.id}
              href={buildProjectUrl(entry.id)}
              onClick={(event) => {
                if (isModifiedClick(event)) return;
                event.preventDefault();
                onSelectProject(entry.id);
              }}
              className="group border-border bg-card hover:border-foreground/25 hover:bg-accent/40 flex flex-col overflow-hidden rounded-xl border transition-colors"
            >
              <CardThumbnail svg={entry.thumbnail} />
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-semibold">{entry.title}</h2>
                  </div>
                  <p className="text-muted-foreground mt-2 line-clamp-3 text-sm leading-relaxed">
                    {entry.description}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between gap-2 pt-2">
                  <code className="text-muted-foreground bg-muted rounded px-1.5 py-0.5 font-mono text-[11px]">
                    apps/{entry.id}
                  </code>
                  <span className="inline-flex items-center gap-1 text-xs font-medium transition-transform group-hover:translate-x-0.5">
                    Explore
                    <ArrowRight className="size-3.5" />
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </main>
  );
}

function TopBar({
  activeVisualizer,
  headerOpen,
  onToggleHeader,
  onSelectProject,
}: {
  activeVisualizer: VisualizerEntry | undefined;
  headerOpen: boolean;
  onToggleHeader: () => void;
  onSelectProject: (projectId: string | null) => void;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    addEventListener("keydown", handleKeyDown);
    return () => removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const items: readonly { id: string | null; label: string }[] = [
    { id: null, label: "All" },
    ...VISUALIZERS.map((entry) => ({ id: entry.id, label: entry.title })),
  ];

  const renderLink = (
    item: { id: string | null; label: string },
    className: (isActive: boolean) => string,
  ) => {
    const isActive = (activeVisualizer?.id ?? null) === item.id;
    return (
      <a
        key={item.id ?? "all"}
        href={buildProjectUrl(item.id)}
        aria-current={isActive ? "page" : undefined}
        onClick={(event) => {
          if (isModifiedClick(event)) return;
          event.preventDefault();
          setMobileMenuOpen(false);
          onSelectProject(item.id);
        }}
        className={className(isActive)}
      >
        {item.label}
      </a>
    );
  };

  if (!headerOpen) {
    return (
      <button
        type="button"
        aria-label="Show header navbar"
        aria-expanded={false}
        title="Show header navbar"
        onClick={onToggleHeader}
        className="border-border bg-card/90 text-muted-foreground hover:bg-muted hover:text-foreground fixed top-2.5 right-3 z-40 flex size-8 items-center justify-center rounded-md border shadow-sm backdrop-blur transition-colors"
      >
        <PanelTopOpen className="size-4" />
      </button>
    );
  }

  return (
    <header className="border-border bg-card/95 sticky top-0 z-30 h-12 border-b backdrop-blur">
      <div className="flex h-full min-w-0 items-center gap-3 px-3 sm:px-4">
        <a
          href={buildProjectUrl(null)}
          onClick={(event) => {
            if (isModifiedClick(event)) return;
            event.preventDefault();
            setMobileMenuOpen(false);
            onSelectProject(null);
          }}
          className="flex min-w-0 items-center gap-2 text-sm font-semibold tracking-tight sm:shrink-0"
        >
          <Layers className="size-4 shrink-0" />
          <span className="truncate">Systems Visualized</span>
        </a>

        <span
          aria-hidden="true"
          className="bg-border hidden h-4 w-px shrink-0 md:block"
        />

        <nav
          id="desktop-nav"
          aria-label="Visualizers"
          className="hidden min-w-0 items-center gap-1 overflow-x-auto py-1 md:flex"
        >
          {items.map((item) =>
            renderLink(item, (isActive) =>
              cn(
                "hover:bg-muted shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                isActive ? "bg-muted text-foreground" : "text-muted-foreground",
              ),
            ),
          )}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub repository"
            title="View on GitHub"
            className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-9 shrink-0 items-center justify-center rounded-md transition-colors"
          >
            <GitHubIcon className="size-4" />
          </a>

          <button
            type="button"
            aria-label="Hide header navbar"
            aria-expanded={true}
            title="Hide header navbar"
            onClick={() => {
              setMobileMenuOpen(false);
              onToggleHeader();
            }}
            className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-9 shrink-0 items-center justify-center rounded-md transition-colors"
          >
            <PanelTopClose className="size-4" />
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="hover:bg-muted -mr-2 flex size-9 shrink-0 items-center justify-center rounded-md transition-colors md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="size-5" />
            ) : (
              <Menu className="size-5" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <>
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-x-0 top-full -z-10 h-screen bg-black/30 md:hidden"
          />
          <nav
            id="mobile-nav"
            aria-label="Visualizers"
            className="border-border bg-card absolute inset-x-0 top-full max-h-[calc(100dvh-3rem)] space-y-1 overflow-y-auto border-b px-3 py-2 shadow-lg md:hidden"
          >
            {items.map((item) =>
              renderLink(item, (isActive) =>
                cn(
                  "hover:bg-muted block rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground",
                ),
              ),
            )}
          </nav>
        </>
      )}
    </header>
  );
}

export default function App() {
  const [projectId, setProjectId] = useState<string>(parseProjectFromLocation);
  const [headerOpen, setHeaderOpen] = useState(true);

  useEffect(() => {
    const handlePopState = (): void => {
      setProjectId(parseProjectFromLocation());
    };
    addEventListener("popstate", handlePopState);
    return () => removeEventListener("popstate", handlePopState);
  }, []);

  const activeVisualizer = projectId ? findVisualizer(projectId) : undefined;

  useEffect(() => {
    document.title = activeVisualizer
      ? `${activeVisualizer.title} — Systems Visualized`
      : "Systems Visualized";
  }, [activeVisualizer]);

  const selectProject = (nextProjectId: string | null): void => {
    const nextUrl = buildProjectUrl(nextProjectId);
    history.pushState(null, "", nextUrl);
    setProjectId(nextProjectId ?? "");
    scrollTo(0, 0);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar
        activeVisualizer={activeVisualizer}
        headerOpen={headerOpen}
        onToggleHeader={() => setHeaderOpen((open) => !open)}
        onSelectProject={selectProject}
      />

      {activeVisualizer ? (
        <div
          key={activeVisualizer.id}
          className={cn(
            "flex-1 [&>div>main]:max-w-none",
            headerOpen
              ? "lg:[&>div]:min-h-[calc(100vh-3rem)] lg:[&>div>nav]:top-12 lg:[&>div>nav]:h-[calc(100vh-3rem)]"
              : "lg:[&>div]:min-h-screen lg:[&>div>nav]:top-0 lg:[&>div>nav]:h-screen",
          )}
        >
          <VisualizerErrorBoundary
            visualizerTitle={activeVisualizer.title}
            onBackHome={() => selectProject(null)}
          >
            <Suspense
              fallback={
                <div className="text-muted-foreground p-6 text-sm">
                  Loading {activeVisualizer.title}...
                </div>
              }
            >
              <activeVisualizer.Component />
            </Suspense>
          </VisualizerErrorBoundary>
        </div>
      ) : (
        <OverviewPage
          missingProjectId={projectId}
          onSelectProject={(id) => selectProject(id)}
        />
      )}
    </div>
  );
}
