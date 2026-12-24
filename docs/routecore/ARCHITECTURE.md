# iPMAN ROUTECORE — Hybrid Streaming Architecture

**Status:** Architecture baseline and implementation plan  
**Scope:** Cinema and Live TV, equal priority  
**Style:** Modular control plane with a distributed delivery plane  
**Clients:** Android TV, Android and web PWA

## 1. Objective

ROUTECORE is iPMAN's streaming orchestration and route-selection layer. It selects and monitors authorised paths to existing media sources, adapts policy to measured network/device conditions, and coordinates safe recovery when a route or source degrades.

The target is appliance-like playback: predictable startup, stable quality, recoverable interruptions, preserved viewing position and no avoidable player crashes. No system can guarantee uninterrupted playback when all authorised sources are unavailable or the access network has no usable capacity. In those cases, preserve session state and fail clearly rather than crash or retry-loop.

## 2. Preservation contract

1. Cinema remains Cinema. Preserve seeNEMA catalogue, metadata, provider/source adapters, subtitle/audio selection, watch history, playback position, ExoPlayer and libmpv integrations.
2. Live TV remains Live TV. Preserve iPMan channel catalogue, playlist ingestion, country/category metadata, channel identity, stream provenance, HLS.js and native-HLS fallback.
3. ROUTECORE is orchestration and policy, not a replacement player or content catalogue.
4. Direct authorised source/CDN delivery is the default. Relay media only when the content/provider contract explicitly permits retransmission.
5. Preserve upstream licences, copyright notices and attribution in both repositories.
6. Cinema and Live TV integrations remain independently deployable and independently disableable. ROUTECORE outage must not prevent existing direct playback.

## 3. System context

Client adapters in seeNEMA and iPMan call the ROUTECORE client contract. The ROUTECORE API authenticates the device/session, checks source and route policy, scores eligible routes, and returns a short-lived signed route plan. The existing player still fetches and decodes media. Playback telemetry returns to ROUTECORE for health scoring and recovery decisions.

Control plane: API gateway, identity/device registry, session orchestrator, source registry, route registry, policy engine, route scorer, health workers, failover coordinator, telemetry and admin console.

Delivery plane: direct provider origin/CDN by default; optional provider-approved regional CDN/edge path; optional explicitly permitted regional relay; optional commercial VPN egress as a measured network path only where lawful and contractually permitted.

The API is not in the media byte path by default. This avoids turning one server into a throughput bottleneck or single point of failure.

## 4. Service boundaries

| Module | Responsibility | Boundary |
|---|---|---|
| API Gateway | Versioned HTTPS API, auth middleware, limits | Never proxy arbitrary media |
| Identity & Device Registry | User/device identity, scoped sessions, revocation | No provider passwords in clients |
| Session Orchestrator | Create/refresh/close sessions and route plans | Does not own player/decoder state |
| Source Registry | Source IDs, protocol, provenance, rights and health | Reject untrusted URL registration |
| Route Registry | Approved origins, CDN endpoints, relay regions and capabilities | VPN is not presumed faster |
| Route Scorer | RTT, throughput, loss, availability and QoE scoring | No geography-only decisions |
| Health Workers | Bounded, protocol-aware manifest/playlist/segment probes | No arbitrary/private-network probing |
| Policy Engine | Provider, region, rights, privacy and cost constraints | No DRM/auth/geo-control circumvention |
| Failover Coordinator | Select alternate route/source and resume metadata | No unsafe mid-segment switches |
| Telemetry | Aggregate privacy-minimised QoE metrics | No unnecessary viewing-history collection |
| Admin Console | Route health, rollouts, alerts and audit | No raw tokens, signed URLs or secrets |

Start as a modular monolith with explicit internal interfaces and separately scalable workers. Split services only when load or isolation requires it.

### Client adapters

- Cinema adapter in seeNEMA wraps existing source selection and ExoPlayer/libmpv. It maps existing provider/source IDs to approved route candidates and preserves audio, subtitle and resume state where supported.
- Live TV adapter in iPMan wraps existing channel IDs and HLS.js/native HLS. It maps a channel identity to validated approved alternatives without changing channel metadata or catalogue behavior.
- Both clients retain a direct-play fallback when ROUTECORE is unavailable.

## 5. Hybrid routing and route selection

Eligibility comes before scoring. Exclude routes failing authentication, rights, region, protocol, privacy, cost or security policy. Score remaining routes using normalised recent measurements:

availability + throughput headroom + latency + packet loss + startup success + recent QoE - cost/risk penalties.

Weights are versioned and configurable by media mode and region. Use hysteresis and a minimum dwell time to prevent route flapping. A route change must be player-safe; do not blindly switch an HLS rendition mid-segment.

Network options:
- Direct origin/CDN: preferred baseline.
- Regional CDN/edge: only for provider-approved delivery/caching and with signed URL/cache semantics respected.
- Regional relay: disabled by default; enable only with explicit retransmission permission, capacity planning, abuse controls and egress-cost review.
- Commercial VPN egress: optional candidate only where provider terms and local law permit. It is a route experiment, not a content-unblocking feature. Compare it with direct paths and disable it when worse.

Probe from multiple approved regions. A route healthy from one probe location is not globally healthy.

## 6. Initial API contract

All application endpoints are versioned under /v1, HTTPS-only, authenticated and JSON.

| Endpoint | Purpose |
|---|---|
| POST /v1/sessions | Create session from opaque source ID, media mode and device capability profile |
| POST /v1/sessions/{id}/route-plan | Return selected route, eligible alternatives, expiry and policy reason |
| POST /v1/sessions/{id}/events | Receive startup, playing, rebuffer, fatal-error, route-change and end events |
| POST /v1/sessions/{id}/recover | Request a recovery decision from current source/player state/failure class |
| DELETE /v1/sessions/{id} | Close session and revoke ephemeral route token |
| GET /v1/health/live | Liveness only |
| GET /v1/health/ready | Readiness only |

Route plan fields: session_id, plan_id, expires_at, selected_route_id, candidates, protocol, source_id, playback_compatibility, resume_policy, reason_code and policy_version. Never return provider credentials, VPN configuration, private IPs or internal secrets to clients.

Use opaque source IDs. URL registration is privileged and validated. Do not accept arbitrary URLs from unauthenticated clients.

## 7. Security and privacy model

- TLS 1.2+ (prefer TLS 1.3), HSTS, strict CORS allowlists and secure headers.
- OIDC/OAuth-compatible identity; short-lived access tokens, rotating refresh tokens and individually revocable device sessions.
- Service-to-service workload identity or mTLS; least-privilege service accounts.
- Secrets held only in deployment secret managers, never Git, browser bundles, APK resources or logs.
- Signed short-lived route tokens bound to session, device, source, permitted route and expiry; prevent replay and cross-session reuse.
- SSRF protection: reject loopback, link-local, private and metadata-service destinations; resolve and re-check DNS; restrict redirects, ports and schemes; egress firewall probes and relays.
- Rate limits, request-size limits, concurrency caps, abuse detection and provider quotas.
- Treat playlist/provider metadata as untrusted input; sanitise URLs and metadata; never execute playlist content.
- Do not bypass DRM, authentication, paywalls, geo-licensing, anti-abuse controls or provider rate limits.
- Minimise telemetry to pseudonymous session IDs, coarse network class, device capability class and QoE counters. No precise location by default. Define retention and deletion.
- Audit admin changes to source eligibility, route policy, relay permissions, secrets and rollout configuration.
- Threat model: malicious playlists, SSRF, token theft, route poisoning, compromised probes, relay abuse, supply-chain compromise and telemetry leakage.

## 8. Reliability and playback continuity

- Circuit breakers and bounded exponential backoff with jitter; never retry indefinitely at high frequency.
- Distinguish transient network errors, origin 5xx, permanent 4xx/auth failures, manifest/segment failures and decoder errors.
- Do not mark a source offline from one client error. Require corroborating probes and a time window; health is regional.
- Preserve playback position/player state before controlled source switching. Resume only when stream identity/timeline semantics permit it.
- HLS: preserve HLS.js adaptive bitrate behavior; use measured throughput, conservative startup estimates and bounded memory. Keep native HLS recovery tested.
- Cinema: preserve ExoPlayer/libmpv; tune buffers to device RAM and measured segment throughput, not Wi-Fi link-rate hints alone. Enforce memory ceilings and deterministic resource release.
- One active recovery controller per session to prevent competing retries and reconnect storms.
- ROUTECORE outage falls back to existing direct source resolution. Player failure must not crash the app shell; isolate the player surface and offer retry/source selection.
- Offline playback is out of scope unless content is licensed for offline storage and a secure entitlement model is added.

## 9. Deployment topology

Initial production shape:
- Stateless API containers behind managed HTTPS load balancer/WAF; at least two independent regions when operationally justified.
- Managed PostgreSQL for users/devices, source metadata, route policy, sessions and audit events; backups and point-in-time recovery.
- Redis-compatible cache for short-lived scores, rate limits and session coordination; cache loss must not lose durable state.
- Durable queue for health probes and telemetry aggregation.
- Separate health-probe and telemetry-worker processes with bounded concurrency and dedicated egress policies.
- CDN for static app assets and approved provider/CDN paths only. Do not assume an edge worker can proxy large video economically or legally.
- Regional relay pools are separate deployments and disabled by default.
- Platform secret manager, workload identity, structured logs, metrics, traces, alerting and retention controls.
- Active-active stateless API replicas where feasible; database writes use a controlled primary with tested failover. Workers scale independently.
- Infrastructure-as-code and parity across local, staging and production.

Environments:
- Local: mock sources and deterministic network simulation; no production credentials.
- Staging: provider-approved test streams, synthetic sessions and isolated database.
- Production: canary by media mode/provider/region, feature flags and instant ROUTECORE kill switch.

No public route registry, relay or VPN egress is enabled by default.

## 10. Implementation phases

### Phase 0 — Baseline and contracts
Inventory Cinema provider adapters, fallback, player lifecycle and resume state. Inventory Live TV channel schema, provenance, HLS/native branches and stream-status sync. Record build/test status and baseline QoE. Create source permission/relay eligibility matrix. Freeze client adapter contracts and add contract tests.

Exit: baseline report, rights matrix, API schema and ADRs reviewed.

### Phase 1 — ROUTECORE foundation (no media proxy)
Add server module, auth, session API, source/route registries, policy engine, route scoring, SSRF-safe health workers, audit log, rate limits and kill switch.

Exit: API/security/probe isolation tests and staging deployment pass; direct playback is unchanged when disabled.

### Phase 2 — Client adapters, both modes
Add Live TV and Cinema adapters behind independent feature flags. Route plans reference existing source/channel IDs. Add session telemetry and direct fallback.

Exit: regression tests prove catalogues, playback controls, subtitles/audio, favourites/watch history and resume behavior remain intact.

### Phase 3 — Recovery and QoE
Implement source-aware failover, circuit breakers, bounded retries, hysteresis, player lifecycle/resource watchdogs and admin console. Tune HLS.js, native HLS, ExoPlayer and libmpv against measured device/network profiles.

Exit: network fault injection and physical-device playback gates pass independently for both modes.

### Phase 4 — Hybrid edge/relay expansion
Integrate approved CDN/edge routes. Pilot one authorised relay region only after rights approval, load testing, cost modelling, abuse controls and privacy review. Evaluate VPN egress only as a measured permitted route.

Exit: measurable QoE improvement over direct path, documented rights, acceptable cost and proven failback.

### Phase 5 — Production rollout
Canary by provider, region and media mode. Monitor QoE/crash-free sessions, automatically disable failing cohorts, gradually increase traffic and retain direct fallback. Publish runbooks and incident ownership.

Exit: all release gates pass and no unresolved critical/high security findings.

## 11. Validation and release gates

| Gate | Evidence | Required result |
|---|---|---|
| Build | Web production and Android debug/release builds; lockfile consistency | All target builds green |
| Regression | Cinema and Live TV adapter contract suites | 100% pass; no catalogue/player regression |
| Security | SAST, dependency/secret scans, auth, SSRF and egress tests | No open critical/high findings |
| Route policy | Eligibility, rejection, scoring and hysteresis tests | Deterministic policy suite passes |
| Network resilience | Bandwidth shaping, 2G/3G-like latency, jitter, loss, DNS failure and disconnect/reconnect | No app crash; bounded retries and expected fallback |
| Failover | Origin 5xx, segment 404, timeout and regional probe disagreement | Only eligible healthy alternatives selected |
| QoE | Startup, rebuffer ratio, fatal errors and A/V sync | Agreed baseline improvement; no regression |
| Resource stability | Long sessions on low-RAM TV and desktop profiles | No leak trend, OOM or unbounded buffers |
| TV UX | D-pad, back, play/pause, seek, overlays and aspect ratios | Supported TV matrix passes |
| Operations | Alerts, dashboards, rollback, kill switch and backup restore | Runbook drill succeeds |
| Rights | Source permission and relay-rights register | Every enabled relay/source has documented approval |

Proposed initial targets, to be ratified after baseline: p95 startup under 5 seconds on healthy broadband; rebuffer ratio below 1% on supported stable links; failover decision under 3 seconds after confirmed failure; crash-free playback sessions at least 99.9%. These are engineering targets, not guarantees for all networks. A 2G-like link may require lower resolution or may not sustain a stream.

## 12. Rollback and containment

- Independent ROUTECORE flags for Cinema and Live TV.
- API unavailable, invalid/expired route plan or policy timeout: existing direct source path.
- Scoring regression: pin last-known-good policy version.
- Bad source/route rollout: disable provider/region cohort without disabling app.
- Relay incident: disable relay pool; direct source/CDN remains available.
- Database/cache incident: fail closed for new route decisions, preserve existing player sessions and direct fallback.
- Never deploy production based only on a green unit test.

## 13. Decisions needed before implementation

1. Confirm first deployment platform and budget ceiling for API, database, queue, probes and relay bandwidth.
2. Confirm which source providers permit alternate routing, caching or relaying; relay permission must be explicit.
3. Confirm identity model: existing iPMAN account, guest/device pairing, or both.
4. Confirm target TV matrix: RAM, SoC, Android versions, browsers and desktop platforms.
5. Capture baseline QoE and approve numeric SLOs before tuning route weights.

## 14. Definition of done

Both modes retain their original catalogue and player behavior; each independently consumes route plans and safely falls back; security and rights controls are enforced; fault-injection and physical-device tests pass; dashboards/runbooks exist; and production rollout is canaried with a tested rollback.
