# Rate limiting visualizer

Interactive visualizer for five rate limiting algorithms. Each request is an
animated dot: it flies into the limiter, and is either allowed through to the
server (green) or bounces off rejected (red ✕). A gauge inside the limiter
shows its internal level, and a timeline shows the last 20 seconds of
decisions.

    npm install
    npm run dev
    npm run typecheck

Structure

- `src/data/rateLimitingAlgorithms.ts`: all explanatory text, one entry per algorithm (edit here to change the write-ups)
- `src/simulation/rateLimiterEngine.ts`: pure simulation logic, no React (limiter decisions + request dot animation)
- `src/types.ts`: shared types (`RateLimiterAlgorithmId`, `RateLimiterAlgorithm`)
- `src/components/`: Sidebar, AlgorithmPage, AlgorithmDetails, LabeledSlider, RateLimiterSimulator + RateLimiterCanvas
- `src/components/ui/`: [shadcn/ui](https://ui.shadcn.com) primitives (button, card, slider, badge)
- `src/lib/`: `cn` re-export and the canvas theme reader
- Styling is Tailwind CSS v4 + shadcn theme variables; dark mode follows the system preference
- Routes are hash based, e.g. `#/token-bucket`, `#/sliding-window-counter`

To add an algorithm: add its entry in `src/data/rateLimitingAlgorithms.ts`,
then add its decision logic to `createLimiter` in the engine.
