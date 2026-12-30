import { blockList, cacheLookup, upstream } from "./handlers";
import { byHost, byPathRoundRobin } from "./selectors";
import type { ProxyScenario } from "./types";

const DOCS = "docs.example.com";
const NEWS = "news.example.com";
const SOCIAL = "social.example.com";
const SITE = "shop.example.com";

export const FORWARD_SCENARIO: ProxyScenario = {
  proxyId: "proxy",
  width: 720,
  height: 300,
  nodes: [
    { id: "lan", label: "Office network", x: 10, y: 20, w: 450, h: 260, group: true },
    { id: "alice", label: "Alice", sub: "10.0.0.11", x: 30, y: 70 },
    { id: "bob", label: "Bob", sub: "10.0.0.12", x: 30, y: 190 },
    { id: "proxy", label: "Forward proxy", sub: "203.0.113.7", x: 290, y: 130 },
    { id: "docs", label: "Docs", sub: DOCS, x: 550, y: 40, w: 160 },
    { id: "news", label: "News", sub: NEWS, x: 550, y: 130, w: 160 },
    { id: "social", label: "Social", sub: SOCIAL, x: 550, y: 220, w: 160 },
  ],
  edges: [
    { from: "alice", to: "proxy" },
    { from: "bob", to: "proxy" },
    { from: "proxy", to: "docs" },
    { from: "proxy", to: "news" },
    { from: "proxy", to: "social" },
  ],
  requests: [
    { id: "a-docs", label: "Alice reads the docs", clientId: "alice", method: "GET", host: DOCS, path: "/guide" },
    { id: "b-docs", label: "Bob reads the docs", clientId: "bob", method: "GET", host: DOCS, path: "/guide" },
    { id: "a-news", label: "Alice reads the news", clientId: "alice", method: "GET", host: NEWS, path: "/today" },
    { id: "b-social", label: "Bob opens social media", clientId: "bob", method: "GET", host: SOCIAL, path: "/feed" },
  ],
  handlers: [
    blockList([SOCIAL]),
    cacheLookup(),
    upstream(byHost({ [DOCS]: "docs", [NEWS]: "news" }), {
      cacheable: (request) => request.host === DOCS,
      serverSees: "The server sees 203.0.113.7, not the client's address.",
    }),
  ],
};

export const REVERSE_SCENARIO: ProxyScenario = {
  proxyId: "proxy",
  width: 720,
  height: 340,
  nodes: [
    { id: "backend", label: "Private network", x: 470, y: 10, w: 240, h: 320, group: true },
    { id: "client", label: "Browser", sub: "on the internet", x: 10, y: 144 },
    { id: "proxy", label: "Reverse proxy", sub: SITE, x: 240, y: 144, w: 160 },
    { id: "auth-1", label: "auth-1", sub: "Auth service", x: 520, y: 44 },
    { id: "auth-2", label: "auth-2", sub: "Auth service", x: 520, y: 114 },
    { id: "payments", label: "payments", sub: "Payments service", x: 520, y: 184 },
    { id: "web", label: "web", sub: "Web pages", x: 520, y: 254 },
  ],
  edges: [
    { from: "client", to: "proxy" },
    { from: "proxy", to: "auth-1" },
    { from: "proxy", to: "auth-2" },
    { from: "proxy", to: "payments" },
    { from: "proxy", to: "web" },
  ],
  requests: [
    { id: "login", label: "Log in", clientId: "client", method: "POST", host: SITE, path: "/auth/login" },
    { id: "pay", label: "Pay", clientId: "client", method: "POST", host: SITE, path: "/payments/charge" },
    { id: "home", label: "Open home page", clientId: "client", method: "GET", host: SITE, path: "/pages/home" },
    { id: "unknown", label: "Unknown path", clientId: "client", method: "GET", host: SITE, path: "/secret" },
  ],
  handlers: [
    cacheLookup(),
    upstream(
      byPathRoundRobin([
        { prefix: "/auth/", pool: ["auth-1", "auth-2"] },
        { prefix: "/payments/", pool: ["payments"] },
        { prefix: "/pages/", pool: ["web"] },
      ]),
      {
        cacheable: (request) => request.path.startsWith("/pages/"),
        serverSees: "The client never learns this server exists.",
      },
    ),
  ],
};
