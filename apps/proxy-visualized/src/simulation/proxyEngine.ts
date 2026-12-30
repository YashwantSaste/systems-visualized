import type {
  DiagramSpec,
  DiagramStep,
} from "@systems-visualized/visualizer-core";
import type { ProxyRequest, ProxyScenario, ProxyState } from "./types";

export const INITIAL_PROXY_STATE: ProxyState = { cache: [], turns: {} };

export interface Trace {
  readonly diagram: DiagramSpec;
  readonly state: ProxyState;
  readonly outcome: string;
}

function toDiagram(
  scenario: ProxyScenario,
  steps: readonly DiagramStep[],
): DiagramSpec {
  const { width, height, nodes, edges } = scenario;
  return { width, height, nodes, edges, steps };
}

export function idleDiagram(scenario: ProxyScenario): DiagramSpec {
  return toDiagram(scenario, [
    {
      title: "Waiting for a request",
      text: "Choose a request above. Send the same one twice to see what changes.",
      active: [scenario.proxyId],
    },
  ]);
}

/** Pure function: the same request and state always give the same trace. */
export function traceRequest(
  scenario: ProxyScenario,
  request: ProxyRequest,
  state: ProxyState,
): Trace {
  const arrival: DiagramStep = {
    title: `${request.method} ${request.host}${request.path}`,
    text: "The client sends the request to the proxy.",
    flow: [request.clientId, scenario.proxyId],
    active: [request.clientId],
  };

  for (const handler of scenario.handlers) {
    const result = handler.handle(request, state);
    if (result?.outcome) {
      return {
        diagram: toDiagram(scenario, [arrival, ...result.steps]),
        state: result.state,
        outcome: result.outcome,
      };
    }
  }

  return {
    diagram: toDiagram(scenario, [arrival]),
    state,
    outcome: "502 unhandled",
  };
}
