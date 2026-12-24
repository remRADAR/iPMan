# iPMAN ROUTECORE — Hybrid Global Delivery Architecture

Status: Phase 0 foundation / Phase 1 implementation target  
Product modes: Cinema and Live TV, equal priority  
Runtime target: Android TV first; web/PWA remains supported  
Deployment: no production deployment is authorised by this document.

## Mission

ROUTECORE is the trusted control plane and playback-coordination contract for iPMAN. It selects among operator-approved delivery routes, observes delivery quality and coordinates safe recovery while preserving the viewer session. The quality target is appliance-like playback: predictable start, stable quality and intelligent recovery. No software can promise zero interruption when every authorised origin is unavailable or the network cannot sustain the stream.

## Hybrid topology

1. Route Registry: operator-managed inventory of approved origins, CDN/edge points, regional relays and optional commercial VPN egress gateways. Each route has an owner, allowed purpose, region, supported modes, endpoint allowlist and server-side credential reference.
2. Probe and Health Service: measures latency, throughput, packet loss, availability, TLS validity and stream-specific health from the relevant delivery region. HTTP success alone does not prove a media stream is playable.
3. Route Scoring: deterministic ranking using latency (35%), throughput (30%), packet loss (20%) and availability (15%). Only fresh, healthy, enabled and explicitly authorised routes are eligible.
4. Session Orchestrator: chooses a route at session start and issues a short-lived, scoped route decision. Route changes use hysteresis and cooldowns to prevent oscillation.
5. Delivery Adapters: Live TV HLS and Cinema ExoPlayer/libmpv consume the same route decision contract while retaining native playback engines.
6. Playback Guardian: observes startup, rebuffering, decoder errors, network restoration and source health. It retries transient faults, preserves playback position and changes source only after validating an alternative.
7. Observability: aggregate startup time, rebuffer ratio, fatal errors, route switches, recovery time, memory and decoder failures. Do not log media credentials, signed URLs or personal viewing history.

## Routing policy and security

- Direct origin, CDN/edge, regional relay and commercial VPN egress are peers in one measured route pool; VPN is not automatically preferred.
- VPN egress is optional and only used where the operator has permission and the content provider permits that path.
- Do not bypass DRM, authentication, geographic licensing, rate limits or provider access controls.
- Do not proxy third-party media unless relay rights are established.
- The registry is trusted configuration. Clients cannot submit arbitrary probe URLs or relay destinations.
- Server-side probes must enforce HTTPS, host allowlists, DNS/IP revalidation, private/link-local/loopback rejection, redirect restrictions, response-size/time limits and egress firewall policy to prevent SSRF.
- Stale or malformed telemetry is ineligible. No eligible route means fail closed and preserve current session state.
- Credentials live in a secret manager, never in the app bundle, source code, logs or route API response.

## Shared route decision contract

A route candidate contains a stable route ID, operator-controlled HTTPS endpoint, region, transport type (origin, edge, relay, authorised VPN egress), supported modes (cinema/live-tv), enabled/authorised state, health, latency, measured throughput, packet loss, availability and probe timestamp.

A route decision contains route ID, selected endpoint identifier (not provider credentials), session ID, mode, issue/expiry timestamps, policy version, permitted source scope, failover candidates, signed integrity token and trace ID. The client never receives registry secrets or unrestricted proxy capability.

## Playback continuity

- Preserve content identity, playback position, selected audio/subtitle tracks and viewer intent.
- Retry transient network faults with bounded exponential backoff and jitter.
- Do not mark a source offline on non-fatal player events.
- Validate alternate sources before switching; do not switch on latency noise alone.
- Adaptive bitrate only works when the source manifest offers alternate renditions.
- Buffer budgets respect device RAM, decoder capacity and live-vs-VOD semantics.
- Live TV prioritises fast channel changes and bounded recovery; Cinema can preserve a larger seekable buffer where hardware and source permit.
- Avoid repeated player teardown. Escalate from in-place retry to source reopen, validated alternate source, then a clear recoverable error.

## Delivery phases

### Phase 0 — foundation
Deterministic route ranking, fail-closed eligibility, unit tests and security contract.

### Phase 1 — control plane
Persisted route registry, admin-only management, region-aware health probes with SSRF protections, short-lived signed route decisions and rate limits. No media proxy until legal rights and threat model are approved.

### Phase 2 — player adapters
iPMan HLS adapter and seeNEMA native Android adapter consume the same contract; add playback state snapshots and recovery state machine.

### Phase 3 — observability and resilience
QoE telemetry, circuit breakers, cooldowns, network shaping and real Android TV hardware tests.

### Phase 4 — optional delivery infrastructure
Deploy redundant regional edge/relay nodes only where authorised. Evaluate Cloudflare or other CDN capabilities against measured cost and media-delivery constraints. Keep control-plane availability independent from media-plane availability.

## Release gates

Do not declare production-ready until unit, integration, security and build checks pass in both repositories; route-probe SSRF tests pass; network shaping covers 256/512 kbps and 1 Mbps, high latency, jitter, packet loss and disconnect/restore; controlled authorised source failover is verified; Android TV tests cover supported 720p/1080p/4K hardware, codecs, RAM classes and remotes; long-session tests show no progressive memory growth or crash loop; and deployment, secrets, monitoring and rollback are reviewed.

## Current boundary

The iPMan Live TV catalogue currently stores one stream URL per channel. Route selection cannot create alternate renditions or provider sources. A rights-verified source registry is required for source-level failover. ROUTECORE cannot fix unavailable origins or create bandwidth that the network does not provide.
