# ROUTECORE Live TV Adapter — Integration Contract

The canonical hybrid architecture, service boundaries, API, security model, deployment topology and validation gates are defined in this repository at docs/routecore/ARCHITECTURE.md.

## Preserve the existing Live TV implementation

ROUTECORE must not replace or rewrite:
- Existing channel catalogue, channel identity, country/category metadata and playlist ingestion.
- Source URL provenance and provider attribution.
- Favourites, search, filters, channel status sync and existing UI.
- HLS.js playback and native-HLS fallback.
- Existing design tokens, responsive behavior and television remote-control navigation.

## Adapter boundary

The Live TV adapter submits an opaque channel/source identifier, media mode, supported player capabilities and coarse network hints. ROUTECORE returns a short-lived route plan containing only policy-approved source alternatives for that channel. The existing HLS.js/native-HLS player continues to own media loading, adaptive bitrate selection, decoding and playback controls.

The adapter must:
1. Be independently feature-flagged and remotely disableable.
2. Fall back to the existing direct stream URL when ROUTECORE is unavailable or returns an invalid/expired plan.
3. Never expose provider credentials, VPN configuration, private IPs or route secrets to the browser.
4. Preserve channel identity and UI state when an alternate source is selected.
5. Change source only at a safe player transition; preserve live edge semantics and avoid blind mid-segment switching.
6. Emit privacy-minimised startup, playing, rebuffer, fatal-error, recovery and route-change events.
7. Use one recovery controller, bounded exponential backoff with jitter, circuit breakers and deterministic listener cleanup.
8. Distinguish transient network failures from permanent auth/manifest failures; do not mark a channel offline on a single client-side error.

## Route and source policy

A route is eligible only when its source is authorised, protocol-compatible, region/rights-compatible and healthy from relevant probe regions. Direct origin/CDN is the default. CDN caching, relays and VPN egress are optional and disabled unless provider terms and applicable law permit the exact use. ROUTECORE must not bypass DRM, authentication, subscription, geographic licensing, anti-abuse controls or provider rate limits.

## Live TV validation gates

- Channel IDs, metadata, categories, country filters, favourites and playlist sync are unchanged.
- HLS.js adaptive bitrate and native-HLS fallback remain functional.
- Constrained-bandwidth, high-latency, packet-loss, DNS-failure and reconnect scenarios recover without application crash.
- Source failover selects only an approved, validated alternative for the same channel.
- No retry storm, route flapping or listener/timer leak during rapid channel switching.
- Offline/auth-denied sources are reported accurately without endless retry loops.
- ROUTECORE disabled/unavailable path proves existing direct Live TV playback still works.
- TV D-pad, focus, back, aspect ratio and existing visual tokens remain unchanged.
- Security, rights and release gates from the canonical architecture pass.

## Implementation rule

Do not introduce the Live TV adapter until channel/source contracts are covered by tests and the canonical ROUTECORE API contract is versioned. Implement behind its own feature flag, test in staging, and canary before production.
