import type { LoadBalancerAlgorithmId } from "../types";

/** Palette used for servers and the requests routed to them. */
export const SERVER_COLORS: readonly string[] = [
  "#2f7de1",
  "#e8590c",
  "#2b9a66",
  "#c2255c",
  "#9c36b5",
  "#d4a017",
  "#0ca5b0",
  "#7a8b99",
];

/** Initial weights so weighted algorithms show an effect out of the box. */
const DEFAULT_WEIGHTS: readonly number[] = [3, 2, 1, 1, 1, 1, 1, 1];

/** Number of client dots shown on the left of the diagram. */
export const CLIENT_COUNT = 12;

/** Seconds a request spends animating through each phase. */
const CLIENT_TO_BALANCER_SECONDS = 0.25;
const BALANCER_TO_SERVER_SECONDS = 0.35;
const FAILURE_FADE_SECONDS = 0.5;

/** Clickable server rectangle on the canvas: [x, y, width, height]. */
export type HitBox = readonly [
  x: number,
  y: number,
  width: number,
  height: number,
];

export type RequestPhase =
  | "travelingToBalancer"
  | "travelingToServer"
  | "queued"
  | "serving"
  | "failed"
  | "completed";

export interface SimulatedRequest {
  clientId: number;
  /** Target server index, -1 until the balancer picks one. */
  serverIndex: number;
  phase: RequestPhase;
  /** Animation progress 0..1 within the current phase. */
  progress: number;
  bornAt: number;
  /** Simulation time at which service completes. */
  finishAt: number;
}

export interface Server {
  weight: number;
  /** Response-time multiplier; higher means slower. */
  speedFactor: number;
  isDown: boolean;
  downSince: number;
  /** True once the health check has noticed the failure. */
  downDetected: boolean;
  /** Requests currently assigned (in flight, queued or serving). */
  activeCount: number;
  /** Requests currently being served. */
  busyCount: number;
  queue: SimulatedRequest[];
  sentCount: number;
  failedCount: number;
  /** Exponentially weighted moving average of response latency. */
  smoothedLatencyMs: number;
  /** Running score used by smooth weighted round robin. */
  smoothScore: number;
}

export interface LoadBalancerConfig {
  requestsPerSecond: number;
  serviceTimeMs: number;
  concurrencyPerServer: number;
  healthCheckDelaySeconds: number;
  serverCount: number;
  /** When true, a few clients generate most of the traffic. */
  skewedClients: boolean;
}

export interface LoadBalancerState extends LoadBalancerConfig {
  algorithm: LoadBalancerAlgorithmId;
  usesWeights: boolean;
  isPaused: boolean;
  now: number;
  /** Fractional requests carried over between simulation steps. */
  spawnCarry: number;
  servers: Server[];
  requests: SimulatedRequest[];
  /** Last server index each client was routed to, -1 if none yet. */
  clientAssignments: number[];
  completedCount: number;
  failedCount: number;
  averageLatencyMs: number;
  roundRobinIndex: number;
  /** Sorted (hash, serverIndex) pairs for consistent hashing. */
  hashRing: Array<[hash: number, serverIndex: number]> | null;
  /** Cache key; the ring is rebuilt when membership or weights change. */
  hashRingKey: string;
  /** Server rectangles, written by the canvas for click handling. */
  serverHitBoxes: HitBox[];
}

export const DEFAULT_LOAD_BALANCER_CONFIG: LoadBalancerConfig = {
  requestsPerSecond: 10,
  serviceTimeMs: 1200,
  concurrencyPerServer: 4,
  healthCheckDelaySeconds: 2,
  serverCount: 5,
  skewedClients: false,
};

/** Fast integer hash with good avalanche behaviour (fmix-style). */
export function hashInteger(value: number): number {
  let hashed = value;
  hashed = Math.imul(hashed ^ (hashed >>> 16), 0x45d9f3b);
  hashed = Math.imul(hashed ^ (hashed >>> 16), 0x45d9f3b);
  return (hashed ^ (hashed >>> 16)) >>> 0;
}

export const createServer = (index: number, serviceTimeMs: number): Server => ({
  weight: DEFAULT_WEIGHTS[index] ?? 1,
  speedFactor: 1,
  isDown: false,
  downSince: 0,
  downDetected: false,
  activeCount: 0,
  busyCount: 0,
  queue: [],
  sentCount: 0,
  failedCount: 0,
  smoothedLatencyMs: serviceTimeMs,
  smoothScore: 0,
});

export function createLoadBalancerState(): LoadBalancerState {
  return {
    ...DEFAULT_LOAD_BALANCER_CONFIG,
    algorithm: "round-robin",
    usesWeights: false,
    isPaused: false,
    now: 0,
    spawnCarry: 0,
    servers: [],
    requests: [],
    clientAssignments: Array<number>(CLIENT_COUNT).fill(-1),
    completedCount: 0,
    failedCount: 0,
    averageLatencyMs: 0,
    roundRobinIndex: 0,
    hashRing: null,
    hashRingKey: "",
    serverHitBoxes: [],
  };
}

/** Grow or shrink the server list to match the configured count. */
export function syncServerCount(state: LoadBalancerState): void {
  while (state.servers.length < state.serverCount) {
    state.servers.push(createServer(state.servers.length, state.serviceTimeMs));
  }
  state.servers.length = state.serverCount;
}

/** Indices of servers the balancer still believes are healthy. */
export function healthyServerIndices(state: LoadBalancerState): number[] {
  const indices: number[] = [];
  state.servers.forEach((server, index) => {
    if (!server.downDetected) indices.push(index);
  });
  return indices;
}

const randomIndexFrom = (indices: readonly number[]): number =>
  indices[Math.floor(Math.random() * indices.length)]!;

function pickServer(
  state: LoadBalancerState,
  request: SimulatedRequest,
  healthy: readonly number[],
): number {
  const servers = state.servers;
  const pickLowestBy = (score: (index: number) => number): number => {
    let best = healthy[0]!;
    for (const index of healthy) if (score(index) < score(best)) best = index;
    return best;
  };

  switch (state.algorithm) {
    case "round-robin":
      return healthy[state.roundRobinIndex++ % healthy.length]!;

    case "weighted-round-robin": {
      // Smooth weighted round robin (as used by nginx).
      let totalWeight = 0;
      let best = healthy[0]!;
      for (const index of healthy) {
        const server = servers[index]!;
        server.smoothScore += server.weight;
        totalWeight += server.weight;
        if (server.smoothScore > servers[best]!.smoothScore) best = index;
      }
      servers[best]!.smoothScore -= totalWeight;
      return best;
    }

    case "random":
      return randomIndexFrom(healthy);

    case "power-of-two-choices": {
      // Sample two servers, keep the less loaded one.
      const first = randomIndexFrom(healthy);
      const second = randomIndexFrom(healthy);
      return servers[first]!.activeCount <= servers[second]!.activeCount
        ? first
        : second;
    }

    case "least-connections":
      // Tiny random jitter breaks ties between equally loaded servers.
      return pickLowestBy(
        (index) => servers[index]!.activeCount + Math.random() * 0.01,
      );

    case "weighted-least-connections":
      return pickLowestBy(
        (index) =>
          servers[index]!.activeCount / servers[index]!.weight +
          Math.random() * 0.001,
      );

    case "least-response-time":
      return pickLowestBy(
        (index) =>
          servers[index]!.smoothedLatencyMs * (servers[index]!.activeCount + 1),
      );

    case "ip-hash":
      return healthy[hashInteger(request.clientId + 1000) % healthy.length]!;

    case "consistent-hashing": {
      const ringKey = healthy
        .map((index) => `${index}:${servers[index]!.weight}`)
        .join();
      if (state.hashRing === null || ringKey !== state.hashRingKey) {
        state.hashRingKey = ringKey;
        const ring: Array<[number, number]> = [];
        for (const index of healthy) {
          const virtualNodeCount = servers[index]!.weight * 30;
          for (
            let virtualNode = 0;
            virtualNode < virtualNodeCount;
            virtualNode++
          ) {
            ring.push([
              hashInteger(index * 7919 + virtualNode * 104729 + 1),
              index,
            ]);
          }
        }
        ring.sort((first, second) => first[0] - second[0]);
        state.hashRing = ring;
      }
      const requestKey = hashInteger(request.clientId + 1000);
      const hit =
        state.hashRing.find(([hash]) => hash >= requestKey) ??
        state.hashRing[0]!;
      return hit[1];
    }
  }
}

export function spawnRequest(state: LoadBalancerState): void {
  // Cubing the random value skews traffic toward low-numbered clients.
  const clientId = state.skewedClients
    ? Math.floor(Math.random() ** 3 * CLIENT_COUNT)
    : Math.floor(Math.random() * CLIENT_COUNT);
  state.requests.push({
    clientId,
    serverIndex: -1,
    phase: "travelingToBalancer",
    progress: 0,
    bornAt: state.now,
    finishAt: 0,
  });
}

function dispatch(state: LoadBalancerState, request: SimulatedRequest): void {
  const healthy = healthyServerIndices(state);
  request.progress = 0;
  if (healthy.length === 0) {
    request.phase = "failed";
    state.failedCount++;
    return;
  }
  const serverIndex = pickServer(state, request, healthy);
  const server = state.servers[serverIndex]!;
  request.serverIndex = serverIndex;
  server.activeCount++;
  server.sentCount++;
  state.clientAssignments[request.clientId] = serverIndex;
  request.phase = "travelingToServer";
}

function startService(
  state: LoadBalancerState,
  request: SimulatedRequest,
): void {
  const server = state.servers[request.serverIndex]!;
  server.busyCount++;
  request.phase = "serving";
  const jitter = 0.6 + 0.8 * Math.random();
  request.finishAt =
    state.now + (state.serviceTimeMs / 1000) * server.speedFactor * jitter;
}

function failRequest(
  state: LoadBalancerState,
  request: SimulatedRequest,
): void {
  const server = state.servers[request.serverIndex]!;
  server.activeCount--;
  server.failedCount++;
  state.failedCount++;
  request.phase = "failed";
  request.progress = 0;
}

function arriveAtServer(
  state: LoadBalancerState,
  request: SimulatedRequest,
): void {
  const server = state.servers[request.serverIndex]!;
  if (server.isDown) {
    failRequest(state, request);
    return;
  }
  if (server.busyCount < state.concurrencyPerServer) {
    startService(state, request);
  } else {
    request.phase = "queued";
    server.queue.push(request);
  }
}

function completeRequest(
  state: LoadBalancerState,
  request: SimulatedRequest,
): void {
  const server = state.servers[request.serverIndex]!;
  const latencyMs = (state.now - request.bornAt) * 1000;
  server.busyCount--;
  server.activeCount--;
  server.smoothedLatencyMs = server.smoothedLatencyMs * 0.8 + latencyMs * 0.2;
  state.averageLatencyMs = state.averageLatencyMs
    ? state.averageLatencyMs * 0.95 + latencyMs * 0.05
    : latencyMs;
  state.completedCount++;
  request.phase = "completed";
}

export function toggleServerDown(
  state: LoadBalancerState,
  serverIndex: number,
): void {
  const server = state.servers[serverIndex];
  if (!server) return;
  server.isDown = !server.isDown;
  if (server.isDown) {
    server.downSince = state.now;
    // A zero health check delay means the failure is detected instantly.
    server.downDetected = state.healthCheckDelaySeconds === 0;
    for (const request of state.requests) {
      if (
        request.serverIndex === serverIndex &&
        (request.phase === "queued" || request.phase === "serving")
      ) {
        failRequest(state, request);
      }
    }
    server.queue = [];
    server.busyCount = 0;
  } else {
    server.downDetected = false;
    server.smoothedLatencyMs = state.serviceTimeMs;
  }
  state.hashRingKey = "";
}

export function stepSimulation(
  state: LoadBalancerState,
  deltaSeconds: number,
): void {
  state.now += deltaSeconds;

  // Spawn new requests with randomised arrival jitter.
  state.spawnCarry +=
    state.requestsPerSecond * deltaSeconds * (0.5 + Math.random());
  while (state.spawnCarry >= 1) {
    state.spawnCarry--;
    spawnRequest(state);
  }

  // Let the health check notice failed servers after the configured delay.
  state.servers.forEach((server) => {
    if (
      server.isDown &&
      !server.downDetected &&
      state.now - server.downSince >= state.healthCheckDelaySeconds
    ) {
      server.downDetected = true;
    }
  });

  for (const request of state.requests) {
    if (request.phase === "travelingToBalancer") {
      request.progress += deltaSeconds / CLIENT_TO_BALANCER_SECONDS;
      if (request.progress >= 1) dispatch(state, request);
    } else if (request.phase === "travelingToServer") {
      request.progress += deltaSeconds / BALANCER_TO_SERVER_SECONDS;
      if (request.progress >= 1) arriveAtServer(state, request);
    } else if (request.phase === "serving" && state.now >= request.finishAt) {
      completeRequest(state, request);
    } else if (request.phase === "failed") {
      request.progress += deltaSeconds / FAILURE_FADE_SECONDS;
    }
  }

  // Drain queues into any free service slots.
  state.servers.forEach((server) => {
    while (
      server.queue.length > 0 &&
      server.busyCount < state.concurrencyPerServer
    ) {
      const queuedRequest = server.queue.shift();
      if (queuedRequest) startService(state, queuedRequest);
    }
  });

  state.requests = state.requests.filter(
    (request) =>
      !(
        request.phase === "completed" ||
        (request.phase === "failed" && request.progress >= 1)
      ),
  );
}

export function resetStatistics(state: LoadBalancerState): void {
  state.servers.forEach((server) => {
    server.sentCount = 0;
    server.failedCount = 0;
    server.smoothScore = 0;
    server.smoothedLatencyMs = state.serviceTimeMs;
  });
  state.completedCount = 0;
  state.failedCount = 0;
  state.averageLatencyMs = 0;
  state.roundRobinIndex = 0;
  state.hashRingKey = "";
}

/**
 * Jain's fairness index over requests per unit of weight:
 * 1 means perfectly balanced. Null until enough traffic has flowed.
 */
export function balanceScore(state: LoadBalancerState): number | null {
  const totalSent = state.servers.reduce(
    (sum, server) => sum + server.sentCount,
    0,
  );
  if (totalSent <= 10) return null;
  const shares = state.servers
    .filter((server) => !server.isDown)
    .map(
      (server) => server.sentCount / (state.usesWeights ? server.weight : 1),
    );
  const sum = shares.reduce((total, share) => total + share, 0);
  const sumOfSquares = shares.reduce(
    (total, share) => total + share * share,
    0,
  );
  return sumOfSquares ? (sum * sum) / (shares.length * sumOfSquares) : null;
}
