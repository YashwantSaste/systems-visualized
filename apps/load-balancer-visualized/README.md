# Load balancing visualizer

Interactive visualizer for nine load balancing algorithms, with a live
simulation and a full write-up for each algorithm.

Run these from the monorepo root (the app uses the local shared kit workspace):

    npm install
    npm --workspace=load-balancer-visualizer run dev
    npm --workspace=load-balancer-visualizer run typecheck

Structure

- `src/data/loadBalancingAlgorithms.ts`: all explanatory text, one entry per algorithm (edit here to change the write-ups)
- `src/simulation/loadBalancerEngine.ts`: pure simulation logic, no React
- `src/types.ts`: app-specific algorithm ID and type (`LoadBalancerAlgorithmId`, `LoadBalancerAlgorithm`)
- `src/App.tsx`: app wrapper connecting algorithm data and simulator to the shared shell
- `src/components/`: `LoadBalancerSimulator` + `LoadBalancerCanvas`
- `@systems-visualized/visualizer-core`: shared algorithm shell, UI primitives, slider, `cn`, canvas theme reader, and theme CSS
- Styling is Tailwind CSS v4 + shadcn theme variables; dark mode follows the system preference
- Routes are hash based, e.g. `#/round-robin`, `#/consistent-hashing`

To add an algorithm: add its entry in `src/data/loadBalancingAlgorithms.ts`,
then add its selection logic to `pickServer` in the engine.
