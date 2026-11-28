# Systems Visualized

A monorepo and unified React web application for exploring system design
algorithms through interactive simulations and technical write-ups, built for
**single-project deployment**.

## Monorepo structure

```text
systems-visualized/
├── apps/
│   ├── load-balancer-visualized/   # Load balancing algorithms visualizer
│   └── rate-limiter-visualizer/    # Rate limiting algorithms visualizer
├── src/
│   ├── lib/registry.ts             # Auto-discovers apps/*/src/App.tsx
│   ├── components/                 # Shell error boundary and helpers
│   ├── App.tsx                     # Top navigation bar, overview grid, routing
│   └── index.css                   # Shared Tailwind CSS v4 + shadcn theme
├── vite.config.ts                  # Per-workspace `@/` alias resolution
└── package.json                    # npm workspaces + unified root scripts
```

Each folder inside `apps/` remains a self-contained React + Vite workspace. The
root shell automatically discovers every `apps/<folder>/src/App.tsx`, code-splits
it with `React.lazy`, resolves its `@/` imports relative to its own `src/`
directory, and routes between visualizers via `?project=<folder>` while keeping
each visualizer's internal `#/<algorithm>` hash routing intact.

## Getting started

Requires Node.js (`>=20`) and npm.

```bash
git clone https://github.com/YashwantSaste/systems-visualized.git
cd systems-visualized
npm install
npm run dev
```

Open the local URL printed by Vite.

## Single deployment

Build the entire monorepo into one static bundle (`dist/`) from the repository
root:

```bash
npm run build
```

Because visualizer selection uses `?project=<folder>` and algorithm navigation
uses `#/<algorithm>`, the generated `dist/` works on any static host (Vercel,
Netlify, Cloudflare Pages, GitHub Pages) with no extra server rewrite rules.

- **Build command:** `npm run build`
- **Output directory:** `dist`

## Available commands

Run these from the repository root:

| Command                        | Description                                                     |
| ------------------------------ | --------------------------------------------------------------- |
| `npm run dev`                  | Start the unified development server                            |
| `npm run typecheck`            | Type-check the root shell                                       |
| `npm run typecheck:workspaces` | Type-check every app inside `apps/*`                            |
| `npm run build`                | Type-check and build the unified production bundle into `dist/` |
| `npm run build:workspaces`     | Build each `apps/*` workspace individually                      |
| `npm run preview`              | Preview the unified production build locally                    |
| `npm run format:check`         | Check formatting for root shell files                           |
| `npm run format`               | Format root shell files with Prettier                           |

To run a single workspace standalone:

```bash
npm --workspace=load-balancer-visualizer run dev
# Or:
npm --workspace=rate-limiter-visualizer run dev
```

## Adding a new visualizer folder

Drop any compatible React + Vite visualizer folder into `apps/<folder-name>/`.
No changes to the root shell or `package.json` workspaces list are required.

1. Place the new folder at `apps/<folder-name>/` with at least `src/App.tsx`
   (default-exporting its root React component).
2. Metadata is inferred automatically:
   - **Title:** `<title>` in `index.html` (falls back to formatted folder name)
   - **Description:** `description` in `package.json` or the first paragraph of
     `README.md`
3. _(Optional)_ Add `apps/<folder-name>/visualizer.json` to customize how it
   appears in the shell:

   ```json
   {
     "title": "Consistent Hashing",
     "description": "Interactive visualization of hash rings and virtual nodes.",
     "order": 3,
     "hidden": false
   }
   ```

4. If the new visualizer introduces npm packages not already installed at the
   root, run `npm install` at the repository root (npm workspaces will hoist its
   dependencies) and ensure any new CSS variables or plugins are present in
   `src/index.css` if needed.
5. Verify everything builds cleanly:

   ```bash
   npm run typecheck && npm run typecheck:workspaces && npm run build
   ```

## Updating the base project or upstream visualizers

Because every visualizer inside `apps/` is kept untouched by the root shell,
updating an existing visualizer from its upstream source—or updating the shared
base template—stays clean and conflict-free.

### 1. Updating a visualizer from its upstream repo

**Option A — Using `git subtree` (recommended if you track an upstream git repo):**

```bash
# One-time setup (if not already added):
git remote add load-balancer-upstream <upstream-repo-url>

# Pull latest upstream changes directly into apps/<folder>:
git subtree pull --prefix=apps/load-balancer-visualized load-balancer-upstream main --squash
```

**Option B — Manual sync / copy:**

Replace or merge the updated files inside `apps/<visualizer-folder>/` (for
example `src/`, `package.json`, `index.html`, `README.md`) without modifying the
root files.

**After updating an `apps/*` folder:**

1. Compare `apps/<visualizer-folder>/package.json` against root `package.json`
   to see if any dependencies were added or bumped, then run:

   ```bash
   npm install
   ```

2. Check `apps/<visualizer-folder>/src/index.css` for any newly added CSS
   variables or `@theme` tokens and copy them into root `src/index.css` if
   applicable.
3. Verify both the workspace and unified build:

   ```bash
   npm run typecheck && npm run typecheck:workspaces && npm run build
   ```

### 2. Updating the shared base shell & core dependencies

If the underlying base stack (React, Tailwind CSS, shadcn/ui, Vite, Geist font,
or theme tokens) is updated:

1. Update the matching versions in root `package.json` (and in any `apps/*/package.json`
   you want to keep aligned) and run `npm install`.
2. Sync any updated theme tokens or base styles into `src/index.css`.
3. Run the full verification suite before committing:

   ```bash
   npm run typecheck && npm run typecheck:workspaces && npm run build
   ```
