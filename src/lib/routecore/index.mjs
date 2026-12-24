/**
 * iPMAN ROUTECORE — deterministic, policy-first route selection.
 * Ranks pre-registered delivery routes; it does not create tunnels or proxy media.
 * Registry and active health probing belong to the trusted server plane.
 */
const MAX_HEALTH_AGE_MS = 90_000;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const finite = (value) => typeof value === "number" && Number.isFinite(value);

function isAllowedEndpoint(value, allowedHosts) {
  if (typeof value !== "string" || !Array.isArray(allowedHosts)) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return false;
    const host = url.hostname.toLowerCase();
    return allowedHosts.some((entry) => {
      const allowed = String(entry).toLowerCase();
      return host === allowed || host.endsWith("." + allowed);
    });
  } catch {
    return false;
  }
}

function routeIsEligible(route, options) {
  if (!route || route.enabled !== true || route.authorised !== true) return false;
  if (!isAllowedEndpoint(route.endpoint, options.allowedHosts)) return false;
  if (!Array.isArray(route.modes) || !route.modes.includes(options.mode)) return false;
  if (route.health !== "healthy") return false;
  if (!finite(route.checkedAt) || options.now - route.checkedAt > MAX_HEALTH_AGE_MS) return false;
  if (route.checkedAt > options.now + 5_000) return false;
  if (!finite(route.latencyMs) || route.latencyMs < 0) return false;
  if (!finite(route.throughputKbps) || route.throughputKbps <= 0) return false;
  if (!finite(route.packetLossPct) || route.packetLossPct < 0 || route.packetLossPct > 100) return false;
  if (!finite(route.availabilityPct) || route.availabilityPct < 0 || route.availabilityPct > 100) return false;
  return true;
}

/** Score a trusted route from 0–100 using bounded, deterministic signals. */
export function scoreRoute(route) {
  const latency = 35 * (1 - clamp(route.latencyMs, 0, 2_000) / 2_000);
  const throughput = 30 * clamp(Math.log2(1 + route.throughputKbps) / Math.log2(1 + 20_000), 0, 1);
  const loss = 20 * (1 - clamp(route.packetLossPct, 0, 20) / 20);
  const availability = 15 * clamp(route.availabilityPct / 100, 0, 1);
  return Math.round((latency + throughput + loss + availability) * 100) / 100;
}

/** Empty means fail closed: caller retains session state and surfaces recovery UI. */
export function rankRoutes(routes, options) {
  if (!Array.isArray(routes)) return [];
  if (!options || !["cinema", "live-tv"].includes(options.mode)) return [];
  if (!finite(options.now) || !Array.isArray(options.allowedHosts)) return [];
  return routes
    .filter((route) => routeIsEligible(route, options))
    .map((route) => ({ route, score: scoreRoute(route) }))
    .sort((a, b) => b.score - a.score || a.route.latencyMs - b.route.latencyMs)
    .map(({ route, score }) => ({ ...route, score }));
}

export function selectRoute(routes, options) {
  return rankRoutes(routes, options)[0] ?? null;
}

export const ROUTECORE_POLICY = Object.freeze({
  healthMaxAgeMs: MAX_HEALTH_AGE_MS,
  weights: Object.freeze({ latency: 35, throughput: 30, packetLoss: 20, availability: 15 }),
});
