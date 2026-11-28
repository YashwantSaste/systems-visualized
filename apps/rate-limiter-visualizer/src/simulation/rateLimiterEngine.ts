import type { RateLimiterAlgorithmId } from "../types";

/** Seconds of request history kept for the timeline. */
export const HISTORY_SPAN_SECONDS = 20;

/** Seconds a request dot spends in each animation phase. */
export const APPROACH_SECONDS = 0.6;
export const PASS_THROUGH_SECONDS = 0.5;
export const REJECT_FADE_SECONDS = 0.7;

/** Offset either side of a window boundary used by the edge spike. */
const EDGE_SPIKE_OFFSET_SECONDS = 0.3;

export interface RateLimiterConfig {
  requestsPerSecond: number;
  /** Token bucket capacity or leaky bucket queue size. */
  capacity: number;
  refillPerSecond: number;
  leakPerSecond: number;
  /** Maximum requests allowed per window. */
  limitPerWindow: number;
  windowSeconds: number;
}

/** Snapshot of the limiter's internal level for the gauge. */
export interface Gauge {
  value: number;
  max: number;
  label: string;
  /** True while a new request would be rejected right now. */
  isRejecting: boolean;
}

export interface Limiter {
  /** Decide whether a request arriving at time `time` passes. */
  allow(time: number): boolean;
  gauge(time: number): Gauge;
}

export const DEFAULT_RATE_LIMITER_CONFIG: RateLimiterConfig = {
  requestsPerSecond: 6,
  capacity: 10,
  refillPerSecond: 5,
  leakPerSecond: 5,
  limitPerWindow: 10,
  windowSeconds: 5,
};

/** Window-based limiters share the limit/window controls. */
export const isWindowed = (algorithmId: RateLimiterAlgorithmId): boolean =>
  algorithmId === "fixed-window" ||
  algorithmId === "sliding-window-log" ||
  algorithmId === "sliding-window-counter";

export function createLimiter(
  algorithmId: RateLimiterAlgorithmId,
  config: RateLimiterConfig,
): Limiter {
  let tokens = config.capacity;
  let queueLevel = 0;
  let lastUpdate = 0;
  let windowCount = 0;
  let windowIndex = -1;
  let previousWindowCount = 0;
  const requestLog: number[] = [];

  const refilledTokens = (time: number): number =>
    Math.min(
      config.capacity,
      tokens + (time - lastUpdate) * config.refillPerSecond,
    );

  const leakedLevel = (time: number): number =>
    Math.max(0, queueLevel - (time - lastUpdate) * config.leakPerSecond);

  /** Advance to the window containing `time`, optionally carrying the count. */
  const rollWindow = (time: number, carryCount: boolean): void => {
    const index = Math.floor(time / config.windowSeconds);
    if (index !== windowIndex) {
      previousWindowCount =
        carryCount && index === windowIndex + 1 ? windowCount : 0;
      windowCount = 0;
      windowIndex = index;
    }
  };

  /** Sliding window counter: previous window weighted by overlap. */
  const estimatedCount = (time: number): number => {
    const index = Math.floor(time / config.windowSeconds);
    const previous =
      index === windowIndex
        ? previousWindowCount
        : index === windowIndex + 1
          ? windowCount
          : 0;
    const positionInWindow = time / config.windowSeconds - index;
    return (
      previous * (1 - positionInWindow) +
      (index === windowIndex ? windowCount : 0)
    );
  };

  switch (algorithmId) {
    case "token-bucket":
      return {
        allow(time) {
          tokens = refilledTokens(time);
          lastUpdate = time;
          if (tokens >= 1) {
            tokens--;
            return true;
          }
          return false;
        },
        gauge(time) {
          const value = refilledTokens(time);
          return {
            value,
            max: config.capacity,
            label: `${value.toFixed(1)} of ${config.capacity} tokens`,
            isRejecting: value < 1,
          };
        },
      };

    case "leaky-bucket":
      return {
        allow(time) {
          queueLevel = leakedLevel(time);
          lastUpdate = time;
          if (queueLevel + 1 <= config.capacity) {
            queueLevel++;
            return true;
          }
          return false;
        },
        gauge(time) {
          const value = leakedLevel(time);
          return {
            value,
            max: config.capacity,
            label: `queue ${value.toFixed(1)} of ${config.capacity}`,
            isRejecting: value + 1 > config.capacity,
          };
        },
      };

    case "fixed-window":
      return {
        allow(time) {
          rollWindow(time, false);
          if (windowCount < config.limitPerWindow) {
            windowCount++;
            return true;
          }
          return false;
        },
        gauge(time) {
          const value =
            Math.floor(time / config.windowSeconds) === windowIndex
              ? windowCount
              : 0;
          return {
            value,
            max: config.limitPerWindow,
            label: `${value} of ${config.limitPerWindow} in this window`,
            isRejecting: value >= config.limitPerWindow,
          };
        },
      };

    case "sliding-window-log":
      return {
        allow(time) {
          while (
            requestLog.length &&
            requestLog[0]! <= time - config.windowSeconds
          ) {
            requestLog.shift();
          }
          if (requestLog.length < config.limitPerWindow) {
            requestLog.push(time);
            return true;
          }
          return false;
        },
        gauge(time) {
          const value = requestLog.filter(
            (loggedAt) => loggedAt > time - config.windowSeconds,
          ).length;
          return {
            value,
            max: config.limitPerWindow,
            label: `${value} of ${config.limitPerWindow} in the last ${config.windowSeconds}s`,
            isRejecting: value >= config.limitPerWindow,
          };
        },
      };

    case "sliding-window-counter":
      return {
        allow(time) {
          rollWindow(time, true);
          if (estimatedCount(time) + 1 <= config.limitPerWindow) {
            windowCount++;
            return true;
          }
          return false;
        },
        gauge(time) {
          const value = estimatedCount(time);
          return {
            value,
            max: config.limitPerWindow,
            label: `estimate ${value.toFixed(1)} of ${config.limitPerWindow}`,
            isRejecting: value + 1 > config.limitPerWindow,
          };
        },
      };
  }
}

/** One decided request on the timeline. */
export interface LimiterEvent {
  at: number;
  allowed: boolean;
}

/**
 * One request dot flying through the diagram. The limiter decides its
 * fate the moment it reaches the limiter box.
 */
export type AnimatedRequestPhase = "approaching" | "passing" | "rejected";

export interface AnimatedRequest {
  phase: AnimatedRequestPhase;
  /**
   * Animation progress within the current phase. Starts below zero for
   * staggered burst members so they arrive spread out.
   */
  progress: number;
  /** Vertical lane jitter in -1..1 so simultaneous dots stay visible. */
  laneOffset: number;
}

/** A batch of request dots scheduled to be launched at a future time. */
export interface ScheduledBurst {
  launchAt: number;
  count: number;
}

export interface RateLimiterRuntime {
  algorithmId: RateLimiterAlgorithmId;
  config: RateLimiterConfig;
  limiter: Limiter;
  now: number;
  /** Fractional requests carried over between simulation steps. */
  spawnCarry: number;
  animatedRequests: AnimatedRequest[];
  events: LimiterEvent[];
  scheduledBursts: ScheduledBurst[];
  allowedCount: number;
  deniedCount: number;
  isPaused: boolean;
}

export const createRateLimiterRuntime = (
  algorithmId: RateLimiterAlgorithmId,
  config: RateLimiterConfig,
): RateLimiterRuntime => ({
  algorithmId,
  config,
  limiter: createLimiter(algorithmId, config),
  now: 0,
  spawnCarry: 0,
  animatedRequests: [],
  events: [],
  scheduledBursts: [],
  allowedCount: 0,
  deniedCount: 0,
  isPaused: false,
});

export function resetRateLimiterRuntime(
  runtime: RateLimiterRuntime,
  config: RateLimiterConfig,
): void {
  runtime.config = config;
  runtime.limiter = createLimiter(runtime.algorithmId, config);
  runtime.animatedRequests = [];
  runtime.events = [];
  runtime.scheduledBursts = [];
  runtime.allowedCount = 0;
  runtime.deniedCount = 0;
  runtime.spawnCarry = 0;
}

function launchRequest(
  runtime: RateLimiterRuntime,
  startProgress: number,
): void {
  runtime.animatedRequests.push({
    phase: "approaching",
    progress: startProgress,
    laneOffset: Math.random() * 2 - 1,
  });
}

/** Called when a dot reaches the limiter: decide, count, and record. */
function decideRequest(
  runtime: RateLimiterRuntime,
  request: AnimatedRequest,
): void {
  const allowed = runtime.limiter.allow(runtime.now);
  runtime.events.push({ at: runtime.now, allowed });
  if (allowed) runtime.allowedCount++;
  else runtime.deniedCount++;
  request.phase = allowed ? "passing" : "rejected";
  request.progress = 0;
}

export function stepRateLimiterSimulation(
  runtime: RateLimiterRuntime,
  deltaSeconds: number,
): void {
  if (runtime.isPaused) return;
  runtime.now += deltaSeconds;

  // Launch steady traffic with randomised arrival jitter.
  runtime.spawnCarry +=
    runtime.config.requestsPerSecond * deltaSeconds * (0.5 + Math.random());
  while (runtime.spawnCarry >= 1) {
    runtime.spawnCarry--;
    launchRequest(runtime, 0);
  }

  // Launch any scheduled bursts whose time has come, slightly staggered.
  runtime.scheduledBursts = runtime.scheduledBursts.filter((burst) => {
    if (runtime.now >= burst.launchAt) {
      for (let index = 0; index < burst.count; index++) {
        launchRequest(runtime, -index * 0.03);
      }
      return false;
    }
    return true;
  });

  // Advance every request dot through its animation phase.
  for (const request of runtime.animatedRequests) {
    if (request.phase === "approaching") {
      request.progress += deltaSeconds / APPROACH_SECONDS;
      if (request.progress >= 1) decideRequest(runtime, request);
    } else if (request.phase === "passing") {
      request.progress += deltaSeconds / PASS_THROUGH_SECONDS;
    } else {
      request.progress += deltaSeconds / REJECT_FADE_SECONDS;
    }
  }
  runtime.animatedRequests = runtime.animatedRequests.filter(
    (request) => request.phase === "approaching" || request.progress < 1,
  );

  // Trim events that have scrolled off the timeline.
  while (
    runtime.events.length &&
    runtime.events[0]!.at < runtime.now - HISTORY_SPAN_SECONDS
  ) {
    runtime.events.shift();
  }
}

export function queueBurst(runtime: RateLimiterRuntime, count: number): void {
  runtime.scheduledBursts.push({ launchAt: runtime.now, count });
}

/**
 * Send a full window's limit so it reaches the limiter just before the
 * next window boundary, and another full limit just after it — the
 * classic fixed-window weakness.
 */
export function queueEdgeOfWindowSpike(runtime: RateLimiterRuntime): void {
  const earliestBoundary =
    runtime.now + APPROACH_SECONDS + EDGE_SPIKE_OFFSET_SECONDS;
  const boundary =
    Math.ceil(earliestBoundary / runtime.config.windowSeconds) *
    runtime.config.windowSeconds;
  runtime.scheduledBursts.push(
    {
      launchAt: boundary - EDGE_SPIKE_OFFSET_SECONDS - APPROACH_SECONDS,
      count: runtime.config.limitPerWindow,
    },
    {
      launchAt: boundary + EDGE_SPIKE_OFFSET_SECONDS - APPROACH_SECONDS,
      count: runtime.config.limitPerWindow,
    },
  );
}

export const countAllowedInLastWindow = (runtime: RateLimiterRuntime): number =>
  runtime.events.filter(
    (event) =>
      event.allowed && event.at > runtime.now - runtime.config.windowSeconds,
  ).length;
