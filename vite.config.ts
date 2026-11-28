import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * Resolves `@/` imports relative to the importing workspace app (`apps/<name>/src/`)
 * or falls back to the root `src/` directory, so incoming visualizer folders work
 * out of the box without rewriting internal imports.
 */
function workspaceAliasPlugin(): Plugin {
  return {
    name: "workspace-alias",
    enforce: "pre",
    async resolveId(source, importer, options) {
      if (!source.startsWith("@/") || !importer) return null;

      const importerClean = importer.split("?")[0];
      const relative = path
        .relative(__dirname, importerClean)
        .replace(/\\/g, "/");
      if (!relative || relative.startsWith("..")) return null;

      const parts = relative.split("/");
      const target =
        parts[0] === "apps" && parts[1] && parts[2] === "src"
          ? path.resolve(__dirname, "apps", parts[1], "src", source.slice(2))
          : path.resolve(__dirname, "src", source.slice(2));

      return this.resolve(target, importer, { ...options, skipSelf: true });
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [workspaceAliasPlugin(), react(), tailwindcss()],
});
