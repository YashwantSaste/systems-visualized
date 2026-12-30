import type { DiagramSpec } from "@systems-visualized/visualizer-core";
import { FORWARD_SCENARIO, REVERSE_SCENARIO } from "../simulation/scenarios";
import type { ProxyScene } from "../types";

const COMPARISON: DiagramSpec = {
  width: 720,
  height: 260,
  nodes: [
    { id: "g1", label: "Forward: works for clients", x: 10, y: 10, w: 700, h: 100, group: true },
    { id: "g2", label: "Reverse: works for servers", x: 10, y: 140, w: 700, h: 100, group: true },
    { id: "c1", label: "Client", sub: "hidden", x: 40, y: 42 },
    { id: "p1", label: "Forward proxy", x: 290, y: 42 },
    { id: "s1", label: "Server", sub: "sees the proxy", x: 540, y: 42 },
    { id: "c2", label: "Client", sub: "sees the proxy", x: 40, y: 172 },
    { id: "p2", label: "Reverse proxy", x: 290, y: 172 },
    { id: "s2", label: "Server", sub: "hidden", x: 540, y: 172 },
  ],
  edges: [
    { from: "c1", to: "p1" },
    { from: "p1", to: "s1" },
    { from: "c2", to: "p2" },
    { from: "p2", to: "s2" },
  ],
  steps: [
    {
      title: "Same shape, different owner",
      text: "Both sit between a client and a server. The difference is whose side they act for.",
      active: ["p1", "p2"],
    },
    {
      title: "A forward proxy hides the client",
      text: "The client's organisation runs it. The server sees the proxy's address.",
      flow: ["p1", "s1"],
      active: ["c1", "p1"],
    },
    {
      title: "A reverse proxy hides the server",
      text: "The service owner runs it. The client sees a single endpoint.",
      flow: ["c2", "p2"],
      active: ["p2", "s2"],
    },
  ],
};

export const PROXY_SCENES: readonly ProxyScene[] = [
  {
    id: "forward-proxy",
    view: "playground",
    scenario: FORWARD_SCENARIO,
    name: "Forward proxy",
    type: "Client side",
    tagline: "Sits in front of clients and hides who is asking.",
    description:
      "A forward proxy sits between clients and the internet. Clients send requests to it, and it contacts the destination for them, so the server sees the proxy's IP address.",
    howItWorks: [
      "The client is configured to send its requests to the proxy.",
      "The proxy applies policy, such as a block list.",
      "It returns a cached copy if it has one.",
      "Otherwise it contacts the server and relays the response.",
    ],
    strengths: [
      "Hides client addresses.",
      "Enforces rules in one place.",
      "Saves bandwidth by caching shared resources.",
    ],
    weaknesses: [
      "Every client must be configured, or traffic intercepted.",
      "HTTPS contents cannot be read or cached without TLS interception.",
      "Headers such as X-Forwarded-For can still reveal the client.",
    ],
    whenToUse:
      "Schools and companies that filter or cache outgoing traffic, or users who want to mask their IP address.",
    tuningNotes:
      "In this demo social.example.com is blocked and only the docs page is cacheable. Requests use plain HTTP, so the proxy can read them.",
    complexity:
      "Each request adds one network hop. A cache hit avoids the trip to the server.",
  },
  {
    id: "reverse-proxy",
    view: "playground",
    scenario: REVERSE_SCENARIO,
    name: "Reverse proxy",
    type: "Server side",
    tagline: "Sits in front of servers and hides what is behind it.",
    description:
      "A reverse proxy is the single public endpoint for a group of backend servers. It decides which one handles each request.",
    howItWorks: [
      "The client sends a request to the site's public address.",
      "The proxy returns a cached response if it has one.",
      "Otherwise it matches the path to a service and picks an instance.",
      "It relays the backend's response to the client.",
    ],
    strengths: [
      "Balances load across instances.",
      "Routes by path, for example as an API gateway.",
      "Lets backends change without clients noticing.",
    ],
    weaknesses: [
      "A single proxy is a single point of failure.",
      "Stale cache entries need an expiry or purge policy.",
      "Routing rules add configuration to maintain.",
    ],
    whenToUse:
      "Any service with several backends, shared TLS termination or cacheable pages. NGINX and HAProxy are common choices.",
    tuningNotes:
      "Press Log in twice to watch round robin alternate. Open the home page twice to see a cache hit.",
    complexity: "Matching checks each route in turn. Round robin is constant time.",
  },
  {
    id: "forward-vs-reverse",
    view: "walkthrough",
    diagram: COMPARISON,
    name: "Forward vs reverse",
    type: "Comparison",
    tagline: "A forward proxy hides the client. A reverse proxy hides the server.",
    description:
      "The two work the same way mechanically. What differs is who deploys them and which side stays hidden.",
    howItWorks: [
      "A forward proxy is chosen by the client side.",
      "A reverse proxy is chosen by the server side.",
    ],
    strengths: [
      "Forward: privacy, filtering and shared caching for users.",
      "Reverse: load balancing, routing and abstraction for services.",
    ],
    weaknesses: [
      "Neither replaces a firewall.",
      "Unlike a VPN, a proxy usually covers specific applications, not the whole device.",
    ],
    whenToUse:
      "Ask whose traffic you want to control: your users' (forward) or your service's (reverse).",
    tuningNotes: "This walkthrough has no settings. Step through it or press Play.",
    complexity: "Both add one hop between client and server.",
  },
];
