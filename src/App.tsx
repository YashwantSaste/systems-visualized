import { Suspense, useEffect, useState, type MouseEvent } from "react";
import { cn } from "cn";
import { ArrowRight, Layers } from "lucide-react";
import CardThumbnail from "./components/CardThumbnail";
import HeroIllustration from "./components/HeroIllustration";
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

function OverviewPage({
  missingProjectId,
  onSelectProject,
}: {
  missingProjectId: string;
  onSelectProject: (projectId: string) => void;
}) {
  return (
    <main className="w-full px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <header className="border-border bg-card mb-8 flex flex-col gap-6 overflow-hidden rounded-2xl border p-6 sm:p-8 md:flex-row md:items-center md:justify-between md:gap-10">
        <div className="max-w-xl">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Systems Visualized
          </h1>
          <p className="text-muted-foreground mt-2 text-sm sm:text-base">
            Interactive simulations and technical write-ups for core system
            design algorithms. Pick a topic below to explore how it behaves
            under load.
          </p>
        </div>
        <HeroIllustration className="mx-auto w-full max-w-xs shrink-0 sm:max-w-sm md:mx-0 md:max-w-md [&>svg]:h-auto [&>svg]:w-full" />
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
  onSelectProject,
}: {
  activeVisualizer: VisualizerEntry | undefined;
  onSelectProject: (projectId: string | null) => void;
}) {
  return (
    <header className="border-border bg-card/95 sticky top-0 z-30 h-12 border-b backdrop-blur">
      <div className="flex h-full items-center gap-3 px-4">
        <a
          href={buildProjectUrl(null)}
          onClick={(event) => {
            if (isModifiedClick(event)) return;
            event.preventDefault();
            onSelectProject(null);
          }}
          className="flex shrink-0 items-center gap-2 text-sm font-semibold tracking-tight"
        >
          <Layers className="size-4" />
          <span>Systems Visualized</span>
        </a>

        <span aria-hidden="true" className="bg-border h-4 w-px shrink-0" />

        <nav
          aria-label="Visualizers"
          className="flex min-w-0 items-center gap-1 overflow-x-auto py-1"
        >
          <a
            href={buildProjectUrl(null)}
            aria-current={!activeVisualizer ? "page" : undefined}
            onClick={(event) => {
              if (isModifiedClick(event)) return;
              event.preventDefault();
              onSelectProject(null);
            }}
            className={cn(
              "hover:bg-muted shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
              !activeVisualizer
                ? "bg-muted text-foreground"
                : "text-muted-foreground",
            )}
          >
            All
          </a>
          {VISUALIZERS.map((entry) => {
            const isActive = activeVisualizer?.id === entry.id;
            return (
              <a
                key={entry.id}
                href={buildProjectUrl(entry.id)}
                aria-current={isActive ? "page" : undefined}
                onClick={(event) => {
                  if (isModifiedClick(event)) return;
                  event.preventDefault();
                  onSelectProject(entry.id);
                }}
                className={cn(
                  "hover:bg-muted shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                  isActive
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground",
                )}
              >
                {entry.title}
              </a>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

export default function App() {
  const [projectId, setProjectId] = useState<string>(parseProjectFromLocation);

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
        onSelectProject={selectProject}
      />

      {activeVisualizer ? (
        <div
          key={activeVisualizer.id}
          className="flex-1 [&>div>main]:max-w-none lg:[&>div]:min-h-[calc(100vh-3rem)] lg:[&>div>nav]:top-12 lg:[&>div>nav]:h-[calc(100vh-3rem)]"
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
