import test from "node:test";
import assert from "node:assert/strict";
import { rankRoutes, scoreRoute, selectRoute } from "../src/lib/routecore/index.mjs";

const now = 1_800_000_000_000;
const allowedHosts = ["edge.example.net"];
function route(id, overrides = {}) {
  return {
    id,
    endpoint: "https://" + id + ".edge.example.net/health",
    modes: ["cinema", "live-tv"],
    region: "eu-west",
    health: "healthy",
    enabled: true,
    authorised: true,
    latencyMs: 80,
    throughputKbps: 12_000,
    packetLossPct: 0.2,
    availabilityPct: 99.9,
    checkedAt: now,
    ...overrides,
  };
}
const options = (mode = "live-tv") => ({ mode, now, allowedHosts });

test("ranks healthier low-latency routes first", () => {
  const fast = route("fast", { latencyMs: 35, throughputKbps: 18_000 });
  const slow = route("slow", { latencyMs: 650, throughputKbps: 2_000 });
  assert.equal(selectRoute([slow, fast], options()).id, "fast");
});
test("supports Cinema and Live TV mode scopes", () => {
  const cinemaOnly = route("cinema", { modes: ["cinema"] });
  assert.equal(selectRoute([cinemaOnly], options("cinema")).id, "cinema");
  assert.equal(selectRoute([cinemaOnly], options("live-tv")), null);
});
test("fails closed for unauthorised, disabled, unhealthy and stale routes", () => {
  const candidates = [
    route("unauthorised", { authorised: false }),
    route("disabled", { enabled: false }),
    route("down", { health: "unhealthy" }),
    route("stale", { checkedAt: now - 90_001 }),
  ];
  assert.deepEqual(rankRoutes(candidates, options("cinema")), []);
});
test("rejects untrusted, non-HTTPS, credential-bearing and local endpoints", () => {
  const candidates = [
    route("foreign", { endpoint: "https://unlisted.example.org/health" }),
    route("http", { endpoint: "http://edge.example.net/health" }),
    route("credentials", { endpoint: "https://user:pass@edge.example.net/health" }),
    route("local", { endpoint: "https://localhost/health" }),
  ];
  assert.deepEqual(rankRoutes(candidates, options()), []);
});
test("rejects malformed telemetry and future health timestamps", () => {
  const candidates = [
    route("nan", { latencyMs: Number.NaN }),
    route("loss", { packetLossPct: 101 }),
    route("future", { checkedAt: now + 10_000 }),
  ];
  assert.deepEqual(rankRoutes(candidates, options()), []);
});
test("score is bounded and deterministic", () => {
  const candidate = route("balanced");
  assert.ok(scoreRoute(candidate) >= 0 && scoreRoute(candidate) <= 100);
  assert.equal(scoreRoute(candidate), scoreRoute(candidate));
});
