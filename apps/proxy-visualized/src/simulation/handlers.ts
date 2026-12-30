import type { ProxyHandler, ProxyRequest, UpstreamSelector } from "./types";

const PROXY = "proxy";

const cacheKey = ({ host, path }: ProxyRequest): string => `${host}${path}`;

/** Rejects requests to listed hosts before they leave the network. */
export function blockList(hosts: readonly string[]): ProxyHandler {
  return {
    handle(request, state) {
      if (!hosts.includes(request.host)) return null;
      return {
        state,
        outcome: "403 blocked by policy",
        steps: [
          {
            title: "Blocked by policy",
            text: `${request.host} is on the block list. The proxy answers 403 itself, so the site never sees the request.`,
            flow: [PROXY, request.clientId],
            failed: [PROXY],
          },
        ],
      };
    },
  };
}

/** Answers GET requests the proxy has already stored. */
export function cacheLookup(): ProxyHandler {
  return {
    handle(request, state) {
      if (request.method !== "GET" || !state.cache.includes(cacheKey(request))) {
        return null;
      }
      return {
        state,
        outcome: "200 served from cache",
        steps: [
          {
            title: "Cache hit",
            text: "The proxy already has this response and returns it without contacting any server.",
            flow: [PROXY, request.clientId],
            active: [PROXY],
          },
        ],
      };
    },
  };
}

/** Sends the request to a server and relays the answer back. */
export function upstream(
  selector: UpstreamSelector,
  options: {
    readonly cacheable: (request: ProxyRequest) => boolean;
    readonly serverSees: string;
  },
): ProxyHandler {
  return {
    handle(request, state) {
      const target = selector.select(request, state);
      if (!target) {
        return {
          state,
          outcome: "404 no route",
          steps: [
            {
              title: "No route matches",
              text: `No rule covers ${request.path}, so the proxy answers 404 and no backend is contacted.`,
              flow: [PROXY, request.clientId],
              failed: [PROXY],
            },
          ],
        };
      }

      const store = options.cacheable(request);
      return {
        state: store
          ? {
              ...target.state,
              cache: [...target.state.cache, cacheKey(request)],
            }
          : target.state,
        outcome: "200 from server",
        steps: [
          {
            title: "Forward to the server",
            text: `${target.reason} ${options.serverSees}`,
            flow: [PROXY, target.nodeId],
            active: [PROXY, target.nodeId],
          },
          {
            title: "Server responds",
            text: store
              ? "The response goes back to the proxy, which keeps a copy for next time."
              : "The response goes back to the proxy. It is not cached.",
            flow: [target.nodeId, PROXY],
            active: [target.nodeId],
          },
          {
            title: "Relay to the client",
            text: "The client receives the response from the proxy, not directly from the server.",
            flow: [PROXY, request.clientId],
            active: [request.clientId],
          },
        ],
      };
    },
  };
}
