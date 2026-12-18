# Docker visualized

Step-by-step visualizer for how Docker works. Each concept is a diagram you can
play through or step with Back and Next: containers vs VMs, Docker architecture
(CLI, dockerd, containerd, runc), what `docker run` does, image layers and the
build cache, and the container lifecycle.

Run these from the monorepo root (the app uses the local shared kit workspace):

    npm install
    npm --workspace=docker-visualized run dev
    npm --workspace=docker-visualized run typecheck

Structure

- `src/data/dockerScenes.ts`: the text and diagram (nodes, edges, steps) for each concept.
- `src/App.tsx`: wires the scenes into `AlgorithmShell` and renders each diagram with `StepDiagram` from the shared kit.

To add a concept, add an entry to `DOCKER_SCENES` and its id to `DockerSceneId` in `src/types.ts`.
