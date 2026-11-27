import type { RateLimiterAlgorithm } from "../types";
export const RATE_LIMITING_ALGORITHMS: readonly RateLimiterAlgorithm[] = [
  {
    id: "token-bucket",
    name: "Token bucket",
    type: "Allows bursts",
    tagline: "Spend a token per request; tokens refill at a steady rate.",
    description:
      "A bucket holds up to a fixed number of tokens. Tokens are added at a constant rate until the bucket is full. Each request needs one token. Idle time builds up credit, so a client can burst up to the bucket size and then continue at the refill rate.",
    howItWorks: [
      "Start with a full bucket of capacity tokens.",
      "Before each request, add (time since last request x refill rate) tokens, capped at capacity.",
      "If at least one token is available, remove it and allow the request.",
      "Otherwise reject it (or ask the client to retry later).",
    ],
    strengths: [
      "Allows controlled bursts while enforcing an average rate.",
      "Memory efficient: two numbers per client.",
      "Simple to implement; widely used by API providers.",
    ],
    weaknesses: [
      "Two parameters to tune (capacity and refill rate).",
      "Does not guarantee a perfectly smooth outflow.",
      "Per-user buckets use memory that grows with users.",
    ],
    whenToUse:
      "Public APIs where short bursts are acceptable but sustained load must be capped.",
    tuningNotes:
      "Capacity is the largest burst. Refill rate is the long-run average. Send a burst: it passes until the bucket drains, then only the refill rate gets through.",
    complexity: "O(1) time and memory per client.",
    pseudocode:
      "refill = min(capacity, tokens + (now - last) * rate)\nif refill >= 1: tokens = refill - 1; allow\nelse: tokens = refill; reject\nlast = now",
  },
  {
    id: "leaky-bucket",
    name: "Leaky bucket",
    type: "Smooths traffic",
    tagline: "Requests queue in a bucket and drain at a constant rate.",
    description:
      "Requests are added to a fixed-size queue and processed at a constant leak rate. If the queue is full, new requests are dropped. The output is smooth regardless of how bursty the input is.",
    howItWorks: [
      "Keep a queue level that drains at the leak rate.",
      "On a request, first subtract the amount leaked since last time.",
      "If level + 1 is within capacity, add the request to the queue and accept it.",
      "If the bucket would overflow, drop the request.",
    ],
    strengths: [
      "Produces a steady, predictable outflow.",
      "Protects downstream systems that cannot handle bursts.",
      "Memory efficient.",
    ],
    weaknesses: [
      "Bursts fill the queue, so recent requests may be dropped while old ones wait.",
      "Queued requests add latency.",
      "Two parameters to tune.",
    ],
    whenToUse:
      "Traffic shaping and protecting backends with a fixed processing rate, such as network egress or payment gateways.",
    tuningNotes:
      "Leak rate is the guaranteed outflow. Capacity is how much burst you absorb before dropping. Raise the incoming rate above the leak rate and the level climbs to capacity, then rejections start.",
    complexity: "O(1) time and memory per client.",
    pseudocode:
      "level = max(0, level - (now - last) * leak)\nif level + 1 <= capacity: level += 1; allow\nelse: reject\nlast = now",
  },
  {
    id: "fixed-window",
    name: "Fixed window counter",
    type: "Simple",
    tagline: "Count requests in fixed time slots and reset at each boundary.",
    description:
      "Time is cut into windows, for example one minute each. A counter tracks requests in the current window and resets when a new window starts. It is the simplest limiter, with one known flaw at window edges.",
    howItWorks: [
      "Compute the current window start: floor(now / window) x window.",
      "If it differs from the stored window, reset the counter to 0.",
      "If counter < limit, increment and allow.",
      "Otherwise reject until the next window.",
    ],
    strengths: [
      "Very easy to implement, including in Redis with INCR and EXPIRE.",
      "Tiny memory footprint.",
      "Clear limits for users.",
    ],
    weaknesses: [
      "Boundary problem: a burst at the end of one window plus a burst at the start of the next can let through up to twice the limit in a short span.",
      "Bursty at window start.",
    ],
    whenToUse:
      "Coarse quotas, such as 1000 calls per hour, where edge effects are acceptable.",
    tuningNotes:
      "Press the edge spike button. The metric Allowed in last window can exceed the limit because both halves of the spike land in different windows.",
    complexity: "O(1) time and memory per client.",
    pseudocode:
      "w = floor(now / window)\nif w != lastWindow: count = 0; lastWindow = w\nif count < limit: count++; allow\nelse: reject",
  },
  {
    id: "sliding-window-log",
    name: "Sliding window log",
    type: "Accurate",
    tagline:
      "Remember every request timestamp and count those in the last window.",
    description:
      "Instead of fixed slots, the window always ends now. The limiter stores a timestamp for each accepted request, removes the ones older than the window, and allows a new request only if fewer than limit remain.",
    howItWorks: [
      "Keep a sorted log of accepted request timestamps.",
      "On a request, drop timestamps older than now - window.",
      "If the log size is below the limit, append now and allow.",
      "Otherwise reject.",
    ],
    strengths: [
      "Exact: never exceeds the limit in any rolling window.",
      "No boundary burst problem.",
    ],
    weaknesses: [
      "Memory grows with the limit: one entry per request.",
      "Cleaning old entries costs time; heavy for high limits and many users.",
    ],
    whenToUse:
      "Strict limits on low-volume, high-value actions such as login attempts or password resets.",
    tuningNotes:
      "Run the edge spike: unlike fixed window, the second half is rejected because the first half is still inside the rolling window.",
    complexity:
      "O(limit) memory per client, amortised O(1) time per request with a deque.",
    pseudocode:
      "while log and log[0] <= now - window: log.popleft()\nif len(log) < limit: log.append(now); allow\nelse: reject",
  },
  {
    id: "sliding-window-counter",
    name: "Sliding window counter",
    type: "Balanced",
    tagline:
      "Blend the previous and current fixed windows to approximate a rolling one.",
    description:
      "A hybrid of fixed window and sliding log. It keeps only two counters. The estimate for the rolling window is the previous window count weighted by how much of it still overlaps, plus the current window count.",
    howItWorks: [
      "Keep counts for the current and previous fixed windows.",
      "Compute the fraction of the current window already elapsed.",
      "Estimate = previous x (1 - fraction) + current.",
      "If estimate + 1 is within the limit, increment the current counter and allow; otherwise reject.",
    ],
    strengths: [
      "Smooths the boundary spike with only two counters.",
      "Memory efficient, scales to many users.",
      "Good accuracy in practice.",
    ],
    weaknesses: [
      "An approximation: it assumes requests were evenly spread in the previous window.",
      "Slightly more complex than a fixed window.",
    ],
    whenToUse:
      "High-scale APIs that want near-rolling accuracy without storing every timestamp.",
    tuningNotes:
      "Run the edge spike and compare with fixed window: the weighted estimate carries over most of the first burst, so far fewer extra requests pass.",
    complexity: "O(1) time, two counters of memory per client.",
    pseudocode:
      "est = prev * (1 - elapsed/window) + curr\nif est + 1 <= limit: curr++; allow\nelse: reject   // roll windows when now crosses a boundary",
  },
];
