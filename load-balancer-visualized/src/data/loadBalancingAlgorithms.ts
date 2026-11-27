import type { LoadBalancerAlgorithm } from "../types";
export const LOAD_BALANCING_ALGORITHMS: readonly LoadBalancerAlgorithm[] = [
  {
    id: "round-robin",
    name: "Round robin",
    type: "Static",
    usesWeights: false,
    tagline: "Rotate through the servers in order, one request each.",
    description:
      "The simplest balancer. It keeps a pointer into the list of healthy servers and advances it after every request. It knows nothing about server size, current load or request cost.",
    howItWorks: [
      "Keep an ordered list of healthy servers and a pointer.",
      "Send the next request to the server at the pointer.",
      "Move the pointer forward, wrapping at the end.",
      "If a server is marked down, it leaves the list and the rotation continues without it.",
    ],
    strengths: [
      "Trivial to implement and reason about.",
      "No per-server state, so it is very cheap.",
      "Perfectly even request counts over time.",
    ],
    weaknesses: [
      "Ignores server capacity: a small server gets as much as a big one.",
      "Ignores in-flight work: slow or long requests pile up on unlucky servers.",
      "Short-lived imbalance if requests differ a lot in cost.",
    ],
    whenToUse:
      "Homogeneous servers with short, similar requests, such as stateless web or API nodes.",
    tuningNotes:
      "Weights are ignored. Raising the response-time multiplier on one server shows the weakness: it keeps receiving the same share and its queue grows.",
    complexity: "O(1) per request, no extra memory beyond the pointer.",
  },
  {
    id: "weighted-round-robin",
    name: "Weighted round robin",
    type: "Static",
    usesWeights: true,
    tagline: "Round robin where bigger servers get proportionally more turns.",
    description:
      "Each server has a weight that states its relative capacity. A weight-3 server receives three requests for every one sent to a weight-1 server. Production implementations such as nginx use a smooth variant so the picks are interleaved instead of arriving as a burst.",
    howItWorks: [
      "Every server has a current score starting at 0.",
      "On each request add each server weight to its score.",
      "Pick the server with the highest score.",
      "Subtract the total of all weights from the winner score.",
      "Repeat. Over one cycle each server is chosen exactly weight times, evenly spread.",
    ],
    strengths: [
      "Models heterogeneous hardware.",
      "Still O(servers) and stateless about load.",
      "Easy to change weights during a deploy, for example for a canary.",
    ],
    weaknesses: [
      "Weights are static guesses; real capacity changes with load.",
      "Cannot react to a server that is slow right now.",
    ],
    whenToUse:
      "Mixed hardware, canary releases (give the new version weight 1 of 20), or draining a server gradually.",
    tuningNotes:
      "The weight sliders directly set the target share, shown as the tick on each bar. Change them while running and watch the bars converge.",
    complexity: "O(n) per request for n servers, O(n) memory for the scores.",
  },
  {
    id: "random",
    name: "Random",
    type: "Static",
    usesWeights: false,
    tagline: "Pick any healthy server uniformly at random.",
    description:
      "Needs no shared state at all, which makes it popular for client-side balancing where many clients cannot coordinate. Over many requests the counts even out, but short windows can be lumpy.",
    howItWorks: [
      "Build the list of healthy servers.",
      "Draw a uniform random index.",
      "Send the request there.",
    ],
    strengths: [
      "No state or coordination.",
      "Works across many independent balancers.",
    ],
    weaknesses: [
      "Noisy in the short run: some server often gets several in a row.",
      "No awareness of load or capacity.",
    ],
    whenToUse:
      "Large fleets of independent clients or proxies, where simplicity beats precision.",
    tuningNotes:
      "Raise the request rate to see the share bars converge to equal. At low rates they stay uneven for longer.",
    complexity: "O(1) per request.",
  },
  {
    id: "power-of-two-choices",
    name: "Power of two choices",
    type: "Load-aware",
    usesWeights: false,
    tagline: "Sample two servers at random and use the less loaded one.",
    description:
      "A famous result from queueing theory: checking just two random servers instead of one cuts the worst-case imbalance from roughly log n / log log n to log log n. You get most of the benefit of least connections without scanning every server.",
    howItWorks: [
      "Pick two servers at random.",
      "Compare their active request counts.",
      "Send the request to the one with fewer active requests (ties go to the first).",
    ],
    strengths: [
      "Near-optimal balance with only two probes.",
      "Scales to very large clusters and works with stale load data.",
      "Avoids the herd effect where every balancer picks the same least-loaded server.",
    ],
    weaknesses: [
      "Needs load information from servers.",
      "Slightly worse than a full scan on small clusters.",
    ],
    whenToUse:
      "Large clusters and distributed balancers, such as service meshes and client-side load balancing.",
    tuningNotes:
      "Make one server slow: its active count rises, so it loses most comparisons and its share drops without any weight change.",
    complexity: "O(1) per request plus load lookups for two servers.",
  },
  {
    id: "least-connections",
    name: "Least connections",
    type: "Load-aware",
    usesWeights: false,
    tagline: "Always choose the server with the fewest requests in flight.",
    description:
      "The balancer tracks the number of active requests on each server and sends new work to the smallest. It automatically adapts to slow servers and requests of different lengths.",
    howItWorks: [
      "Increment a server counter when a request is dispatched.",
      "Decrement it when the response completes.",
      "For a new request, choose the healthy server with the lowest counter.",
    ],
    strengths: [
      "Adapts to uneven request durations.",
      "Backs away from slow or overloaded servers by itself.",
    ],
    weaknesses: [
      "Ignores capacity differences: treats a big and a small server alike.",
      "Needs accurate connection tracking, which is harder with many balancers.",
      "A freshly started server can be flooded because its count is 0.",
    ],
    whenToUse:
      "Long-lived or variable-length requests such as uploads, websockets and database proxies.",
    tuningNotes:
      "Increase the response-time multiplier of one server and its share falls. Weights have no effect.",
    complexity: "O(n) per request, or O(log n) with a heap.",
  },
  {
    id: "weighted-least-connections",
    name: "Weighted least connections",
    type: "Load-aware",
    usesWeights: true,
    tagline: "Least connections, scaled by how big each server is.",
    description:
      "Instead of comparing raw active counts it compares active / weight. A weight-4 server is allowed four times as many in-flight requests as a weight-1 server before it looks equally busy.",
    howItWorks: [
      "Track active requests per server.",
      "Compute active / weight for each healthy server.",
      "Pick the lowest ratio.",
    ],
    strengths: [
      "Respects both capacity and current load.",
      "Handles mixed hardware and variable requests together.",
    ],
    weaknesses: [
      "Still needs weights tuned by hand.",
      "Same tracking requirements as least connections.",
    ],
    whenToUse:
      "Heterogeneous clusters with variable request cost, a common default in hardware balancers.",
    tuningNotes:
      "Weights set capacity, the response-time multiplier models degradation. Try both: the share follows weight until a server slows down.",
    complexity: "O(n) per request.",
  },
  {
    id: "least-response-time",
    name: "Least response time",
    type: "Load-aware",
    usesWeights: false,
    tagline: "Prefer servers that have been answering fastest.",
    description:
      "Combines observed speed with current load. It keeps a moving average of each server response time and multiplies it by the number of active requests plus one, estimating how long a new request would take there.",
    howItWorks: [
      "Record each completed request latency into an exponentially weighted average per server.",
      "Score each server as average latency x (active + 1).",
      "Send the request to the lowest score.",
    ],
    strengths: [
      "Reacts to slow servers before queues grow large.",
      "Naturally handles degraded nodes, noisy neighbours and uneven hardware.",
    ],
    weaknesses: [
      "Latency is noisy, so the average can oscillate.",
      "A fast failing server (instant errors) can look attractive, so pair it with health checks.",
    ],
    whenToUse:
      "Latency-sensitive services where server speed varies, for example across zones or instance types.",
    tuningNotes:
      "Raise the response-time multiplier to see traffic shift away. Recover the server and it slowly earns traffic back as its average falls.",
    complexity: "O(n) per request, small constant state per server.",
  },
  {
    id: "ip-hash",
    name: "IP hash",
    type: "Sticky",
    usesWeights: false,
    tagline: "The same client always lands on the same server.",
    description:
      "The client identifier is hashed and reduced modulo the number of healthy servers. This gives session affinity without storing sessions, which helps when servers keep local caches or state.",
    howItWorks: [
      "Hash the client IP (or another key).",
      "Take the hash modulo the number of healthy servers.",
      "Send to that server every time.",
    ],
    strengths: [
      "Session stickiness with no lookup table.",
      "Good cache locality per client.",
    ],
    weaknesses: [
      "Ignores load, so a few heavy clients can overload one server (try the skew option).",
      "Changing the server count remaps most clients, destroying affinity and caches.",
      "Many clients behind one NAT look like one client.",
    ],
    whenToUse:
      "Legacy stateful apps or per-client caches where the cluster size rarely changes.",
    tuningNotes:
      "Fail a server and watch the client dots on the left change colour in bulk. Turn on skewed clients and the share bars become uneven.",
    complexity: "O(1) per request.",
  },
  {
    id: "consistent-hashing",
    name: "Consistent hashing",
    type: "Sticky",
    usesWeights: true,
    tagline: "Sticky routing that survives servers coming and going.",
    description:
      "Servers are placed at many points on a hash ring. A client hashes to a point and is served by the next server clockwise. When a server leaves, only the clients on its arcs move, roughly 1/n of the total, instead of nearly all.",
    howItWorks: [
      "Give each server many virtual nodes on a ring, proportional to its weight.",
      "Hash the client key to a position on the ring.",
      "Walk clockwise to the first virtual node and use its server.",
      "On failure, its virtual nodes disappear and neighbours absorb only that slice.",
    ],
    strengths: [
      "Stable affinity when the cluster changes.",
      "Weights control ring ownership.",
      "Excellent for caches and sharded data.",
    ],
    weaknesses: [
      "Load can still be uneven, especially with few virtual nodes or hot keys.",
      "More complex than a modulo hash.",
      "Not load-aware.",
    ],
    whenToUse:
      "Distributed caches, sharded stores, and any case where moving a client is expensive.",
    tuningNotes:
      "Compare with IP hash: fail one server and only its own clients change colour. Weights change how many ring points each server owns.",
    complexity:
      "O(log v) per lookup with a sorted ring of v virtual nodes (this demo scans linearly).",
  },
];
