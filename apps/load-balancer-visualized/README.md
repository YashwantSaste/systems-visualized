# Load balancing visualizer

Interactive visualizer for nine load balancing algorithms, with a live
simulation and a full write-up for each algorithm.

    npm install
    npm run dev
    npm run typecheck

Structure

- `src/data/loadBalancingAlgorithms.ts`: all explanatory text, one entry per algorithm (edit here to change the write-ups)
- `src/simulation/loadBalancerEngine.ts`: pure simulation logic, no React
- `src/types.ts`: shared types (`LoadBalancerAlgorithmId`, `LoadBalancerAlgorithm`)
- `src/components/`: Sidebar, AlgorithmPage, AlgorithmDetails, LabeledSlider, LoadBalancerSimulator + LoadBalancerCanvas
- `src/components/ui/`: [shadcn/ui](https://ui.shadcn.com) primitives (button, card, slider, checkbox, badge)
- `src/lib/`: `cn` re-export and the canvas theme reader
- Styling is Tailwind CSS v4 + shadcn theme variables; dark mode follows the system preference
- Routes are hash based, e.g. `#/round-robin`, `#/consistent-hashing`

To add an algorithm: add its entry in `src/data/loadBalancingAlgorithms.ts`,
then add its selection logic to `pickServer` in the engine.
