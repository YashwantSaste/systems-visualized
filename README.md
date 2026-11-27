# Systems Visualized

A collection of interactive visualizations for exploring systems concepts and
how they work.

## Projects

- [Load Balancer Visualizer](./load-balancer-visualized/): Explore how requests
  are distributed across servers.
- [Rate Limiter Visualizer](./rate-limiter-visualizer/): Explore how rate
  limiting controls incoming requests.

## Getting started

The current visualizers require Node.js and npm. Each is a separate application
with its own dependencies.

Clone the repository:

```bash
git clone https://github.com/YashwantSaste/systems-visualized.git
cd systems-visualized
```

Choose a project, install its dependencies, and start its development server:

```bash
cd load-balancer-visualized
# Or: cd rate-limiter-visualizer
npm install
npm run dev
```

Open the local URL printed by Vite. To run another project, repeat these steps
in a separate terminal.

## Available commands

Run these commands from either current project directory:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run typecheck` | Check TypeScript types |
| `npm run build` | Type-check and create a production build |
| `npm run preview` | Preview the production build |
| `npm run format:check` | Check formatting |
| `npm run format` | Format project files |

The current projects use React, TypeScript, Vite, Tailwind CSS, and shadcn/ui.
See each project's README for more details.
