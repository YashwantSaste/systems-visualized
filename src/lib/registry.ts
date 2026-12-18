import { lazy, type ComponentType, type LazyExoticComponent } from "react";

export interface VisualizerManifest {
  readonly title?: string;
  readonly description?: string;
  readonly order?: number;
  readonly hidden?: boolean;
}

export interface VisualizerEntry {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly order: number;
  /** Inline SVG markup from apps/<folder>/thumbnail.svg, if the app has one. */
  readonly thumbnail: string | undefined;
  readonly Component: LazyExoticComponent<ComponentType>;
}

const appModules = import.meta.glob<{ default: ComponentType }>(
  "/apps/*/src/App.tsx",
);

const htmlFiles = import.meta.glob<string>("/apps/*/index.html", {
  eager: true,
  query: "?raw",
  import: "default",
});

const readmeFiles = import.meta.glob<string>("/apps/*/README.md", {
  eager: true,
  query: "?raw",
  import: "default",
});

const packageFiles = import.meta.glob<{
  name?: string;
  description?: string;
}>("/apps/*/package.json", {
  eager: true,
  import: "default",
});

const thumbnailFiles = import.meta.glob<string>("/apps/*/thumbnail.svg", {
  eager: true,
  query: "?raw",
  import: "default",
});

const manifestFiles = import.meta.glob<VisualizerManifest>(
  "/apps/*/visualizer.json",
  {
    eager: true,
    import: "default",
  },
);

function formatFolderName(folder: string): string {
  return folder
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function extractHtmlTitle(html: string | undefined): string | undefined {
  if (!html) return undefined;
  const match = html.match(/<title>([^<]+)<\/title>/i);
  const value = match?.[1]?.trim();
  return value || undefined;
}

function extractReadmeSummary(
  markdown: string | undefined,
): string | undefined {
  if (!markdown) return undefined;
  const lines = markdown.split(/\r?\n/);
  const paragraphLines: string[] = [];
  let inCodeFence = false;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith("```")) {
      inCodeFence = !inCodeFence;
      if (paragraphLines.length > 0) break;
      continue;
    }
    if (inCodeFence) continue;

    if (!trimmed) {
      if (paragraphLines.length > 0) break;
      continue;
    }

    // Skip headings, badges/images, horizontal rules, and indented code blocks.
    if (
      trimmed.startsWith("#") ||
      trimmed.startsWith("!") ||
      trimmed.startsWith("[!") ||
      trimmed.startsWith("---") ||
      rawLine.startsWith("    ")
    ) {
      if (paragraphLines.length > 0) break;
      continue;
    }

    paragraphLines.push(trimmed);
  }

  return paragraphLines.length > 0 ? paragraphLines.join(" ") : undefined;
}

function buildRegistry(): readonly VisualizerEntry[] {
  const entries: VisualizerEntry[] = [];

  for (const [appPath, loader] of Object.entries(appModules)) {
    const match = appPath.match(/^\/apps\/([^/]+)\/src\/App\.tsx$/);
    if (!match) continue;
    const id = match[1];

    const manifest = manifestFiles[`/apps/${id}/visualizer.json`];
    if (manifest?.hidden) continue;

    const pkg = packageFiles[`/apps/${id}/package.json`];
    const html = htmlFiles[`/apps/${id}/index.html`];
    const readme = readmeFiles[`/apps/${id}/README.md`];

    const title =
      manifest?.title?.trim() || extractHtmlTitle(html) || formatFolderName(id);

    const description =
      manifest?.description?.trim() ||
      pkg?.description?.trim() ||
      extractReadmeSummary(readme) ||
      `Interactive visualization for ${title}.`;

    entries.push({
      id,
      title,
      description,
      order: manifest?.order ?? Number.MAX_SAFE_INTEGER,
      thumbnail: thumbnailFiles[`/apps/${id}/thumbnail.svg`],
      Component: lazy(loader),
    });
  }

  entries.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));

  return entries;
}

export const VISUALIZERS: readonly VisualizerEntry[] = buildRegistry();

export function findVisualizer(id: string): VisualizerEntry | undefined {
  return VISUALIZERS.find((entry) => entry.id === id);
}
