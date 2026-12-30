import type {
  DiagramEdge,
  DiagramNode,
  DiagramStep,
} from "@systems-visualized/visualizer-core";

export interface ProxyRequest {
  readonly id: string;
  readonly label: string;
  /** Node id of the client that sends the request. */
  readonly clientId: string;
  readonly method: "GET" | "POST";
  readonly host: string;
  readonly path: string;
}

/** What the proxy remembers between requests. Treated as immutable. */
export interface ProxyState {
  readonly cache: readonly string[];
  readonly turns: Readonly<Record<string, number>>;
}

export interface HandlerResult {
  readonly steps: readonly DiagramStep[];
  readonly state: ProxyState;
  /** Set when the request has been answered and the pipeline should stop. */
  readonly outcome?: string;
}

/** One stage of the proxy pipeline. Return `null` to pass the request on. */
export interface ProxyHandler {
  handle(request: ProxyRequest, state: ProxyState): HandlerResult | null;
}

export interface Upstream {
  readonly nodeId: string;
  readonly reason: string;
  readonly state: ProxyState;
}

/** Strategy for choosing which server receives a request. */
export interface UpstreamSelector {
  select(request: ProxyRequest, state: ProxyState): Upstream | null;
}

export interface ProxyScenario {
  readonly proxyId: string;
  readonly width: number;
  readonly height: number;
  readonly nodes: readonly DiagramNode[];
  readonly edges: readonly DiagramEdge[];
  readonly requests: readonly ProxyRequest[];
  readonly handlers: readonly ProxyHandler[];
}
