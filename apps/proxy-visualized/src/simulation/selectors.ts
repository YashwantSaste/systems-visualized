import type { UpstreamSelector } from "./types";

/** Forward proxy: the client already named the destination. */
export function byHost(
  hosts: Readonly<Record<string, string>>,
): UpstreamSelector {
  return {
    select(request, state) {
      const nodeId = hosts[request.host];
      return nodeId
        ? {
            nodeId,
            state,
            reason: `The proxy connects to ${request.host} on the client's behalf.`,
          }
        : null;
    },
  };
}

export interface Route {
  readonly prefix: string;
  readonly pool: readonly string[];
}

/** Reverse proxy: match the path, then take turns within that pool. */
export function byPathRoundRobin(routes: readonly Route[]): UpstreamSelector {
  return {
    select(request, state) {
      const route = routes.find(({ prefix }) =>
        request.path.startsWith(prefix),
      );
      if (!route) return null;

      const turn = state.turns[route.prefix] ?? 0;
      const nodeId = route.pool[turn % route.pool.length];
      if (!nodeId) return null;

      const balancing =
        route.pool.length > 1
          ? ` Round robin picks ${nodeId} from ${route.pool.length} instances.`
          : "";
      return {
        nodeId,
        reason: `The path matches ${route.prefix}*.${balancing}`,
        state: {
          ...state,
          turns: { ...state.turns, [route.prefix]: turn + 1 },
        },
      };
    },
  };
}
