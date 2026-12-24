# iPMAN ROUTECORE — Existing-Stack Integration Map

**Status:** consolidation plan mapped to existing source; no new runtime service is introduced here.  
**Modes:** Live TV and Cinema.  
**Production deployment:** not authorised.

## Decision

ROUTECORE is an orchestration policy over existing source and player capabilities, not a parallel player, proxy, VPN client, or second source-ranking system. The first foundation implementation added a standalone route scorer. Repository inspection shows that this duplicates responsibilities and is not connected to a real route registry. The unused scorer and its isolated tests have therefore been removed.

## Existing iPMan capabilities to reuse

- `src/components/video-player.tsx`: existing HLS.js playback, adaptive rendition selection, bounded buffering, retry/recovery, online-event recovery, channel health state and listener cleanup. Keep this as the Live TV playback owner.
- `src/lib/server-channels.ts`: existing playlist catalogue aggregation, M3U ingestion and server-side catalogue cache. This is catalogue infrastructure, not a media relay or route registry.
- `src/lib/m3u-parser.ts` and `src/types/iptv.ts`: existing channel parsing and channel model. The current model carries one playback URL per channel; it does not yet model validated alternate origins.
- `src/context/iptv-context.tsx`: existing channel/session state and offline/verified-live state.
- `src/lib/use-tv-navigation.ts`: existing TV navigation; routing changes must not disturb D-pad/player interaction.

## Existing seeNEMA capabilities to reuse

- `StreamAutoPlaySelector` and `AutoPlayRanking`: existing Cinema source/provider ordering, user preference, audio-language and device-playability ranking. Do not create a second generic source-ranking engine.
- `NativeCinemaSources`, `StreamsRepository`, `PlaybackAvailability` and server/addon repositories: existing source discovery, availability and provider integration.
- `PlayerPlaybackNetworking`: existing shared Android playback HTTP client, DNS policy, headers, timeout/retry policy and diagnostics.
- `NuvioExoPlayerPerformanceHelper`: existing device-memory-aware and network-hint-aware ExoPlayer buffering.
- `PlayerEngine.android.kt`: existing ExoPlayer/libmpv runtime, source recovery, track handling and bounded mpv cache.

## Consolidated ROUTECORE responsibilities

1. **Source selection:** reuse each mode's existing provider/source selection. Do not conflate Cinema provider quality ranking with network-route scoring.
2. **Network observation:** use measured player/network outcomes already available. Android link bandwidth is only a startup hint; segment throughput and player telemetry remain authoritative.
3. **Recovery coordination:** retain each existing player's bounded retries, source reopen and network-restoration handling. Add cross-source failover only when an alternate source is known, authorised and validated.
4. **Route selection:** only add a route registry if the deployed system actually has multiple operator-controlled origins/edges/relays. The current repositories do not expose a production global route registry, region-aware probe service, VPN gateway fleet or media relay.
5. **Session continuity:** preserve content/channel identity, playback position, selected tracks, and viewer intent during recovery.
6. **Observability:** aggregate startup time, rebuffer ratio, fatal errors, route/source switches, recovery time, memory and decoder failures. Never log credentials, signed URLs or private viewing history.

## Security and network constraints

- A VPN is an optional measured egress path, not a default speed booster. Use only authorised commercial VPN/relay routes and only where provider licensing and access rules permit.
- Do not bypass DRM, authentication, geo-licensing, rate limits or provider access controls.
- Do not proxy third-party media without explicit relay rights.
- If a future server-side probe is added, enforce strict HTTPS host allowlists, DNS/IP revalidation, private/link-local/loopback rejection, redirect restrictions, response/time limits and egress firewall policy.
- Keep provider credentials server-side. Never expose relay credentials or unrestricted proxy capability to clients.
- If no validated alternative exists, preserve the current playback session and present a recoverable state; do not invent a fallback.

## Known capability gap

Live TV currently stores one stream URL per channel. Catalogue playlist aggregation does not guarantee multiple working origins for the same channel. A rights-verified alternate-source model and health validation are prerequisites for genuine source failover.

The existing code can improve resilience to transient failures, but neither HLS.js nor ExoPlayer can create alternate renditions when a provider supplies only one fixed-quality stream.

## Integration order

1. Stabilise and test the existing Live TV HLS recovery path and existing native Cinema player path.
2. Consolidate duplicate network/source policies into those owners.
3. Add an optional alternate-source mapping to channel/provider data only when the source ownership and licence are verified.
4. Add a route registry only after real operator-controlled regional routes exist.
5. Add measured route selection and failover behind feature flags.
6. Run network shaping and Android TV hardware tests before production release.
