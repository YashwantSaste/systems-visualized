# Kubernetes visualized

Step-by-step visualizer for Kubernetes architecture. Each concept is a diagram you can
play through or step with Back and Next: the cluster overview, the control plane
(API server, etcd, scheduler, controller manager), worker nodes (kubelet,
kube-proxy, runtime, pods), deploying an app and self-healing.

Run these from the monorepo root (the app uses the local shared kit workspace):

    npm install
    npm --workspace=kubernetes-visualized run dev
    npm --workspace=kubernetes-visualized run typecheck

Structure

- `src/data/kubernetesScenes.ts`: the text and diagram (nodes, edges, steps) for each concept.
- `src/App.tsx`: wires the scenes into `AlgorithmShell` and renders each diagram with `StepDiagram` from the shared kit.

To add a concept, add an entry to `KUBERNETES_SCENES` and its id to `KubernetesSceneId` in `src/types.ts`.
