# Proxies visualized

Forward and reverse proxies, based on
[Forward and Reverse Proxies Explained](https://medium.com/@yashwantsaste/forward-and-reverse-proxies-explained-04bab1cd433e).

Run from the monorepo root:

    npm install
    npm --workspace=proxy-visualized run dev

## Structure

- `src/simulation/`: pure, React-free engine.
  - `types.ts`: the `ProxyHandler`, `UpstreamSelector` and `ProxyScenario` contracts.
  - `handlers.ts`: block list, cache and upstream steps of the pipeline.
  - `selectors.ts`: how an upstream is chosen (by host, or by path with round robin).
  - `proxyEngine.ts`: runs a request through the pipeline and returns a `DiagramSpec`.
  - `scenarios.ts`: wires the forward and reverse proxy together.
- `src/components/ProxyPlayground.tsx`: request buttons plus the shared `StepDiagram`.
- `src/data/proxyScenes.ts`: page text and the comparison diagram.

To add behaviour (rate limiting, authentication), write a new `ProxyHandler` and
add it to a scenario's `handlers`. The engine does not change.
