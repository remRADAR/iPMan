# iPMan Native Unification

## Canonical target

This branch is the integration workspace for the final `remRADAR/iPMan` native application. The existing seeNEMA repository is the Cinema source of truth during migration. The existing iPMan repository is the Live TV source of truth during migration.

The target is one Kotlin/Compose native application with two separate modes:
- **Cinema** — retain seeNEMA's movie, series and anime catalogues, provider/add-on/plugin integrations, source selection, fallback, stream configuration, player and supporting infrastructure.
- **Live TV** — port iPMan's channel catalogue, M3U/M3U8 playlist ingestion, scheduled channel sync, metadata, health checks, search and filters, favourites, history, custom playlists and live playback to native Compose.

No WebView, iframe, browser shell or embedded Next.js app is permitted for Live TV.

## Canonical design system

Use seeNEMA's existing tokens and components as the source of truth. Do not approximate or replace them during the Live TV port.

- `composeApp/src/commonMain/kotlin/com/nuvio/app/core/ui/Tokens.kt`: spacing, radius, borders, elevation, opacity, motion, icon sizes, type scale, line heights, letter spacing, breakpoints, z-index, semantic colors, shapes and component tokens.
- `Theme.kt`, `ThemeColors.kt`, `AppTheme.kt`, `CustomThemePalette.kt`, `CustomThemeColors.kt`: palette, typography, theme composition and custom theme behavior.
- `composeApp/src/commonMain/composeResources/font/`: JetBrains Sans assets.
- Existing seeNEMA native navigation, card, row, sheet, dialog and player components.

Preserve original token values, responsive behavior, padding, margins, component sizing, alignment, spacing, motion and hierarchy. Live TV components must consume the same Compose theme locals and token APIs.

## Domain boundaries

Cinema and Live TV must have independent repositories, data models, configuration, source selection, persistence and playback state. Mode switching must not overwrite one domain's settings or playback session with the other's.

The iPMan React/Next.js source is a behavior and data reference only. Port its domain logic into Kotlin and retain the scheduled channel aggregation/snapshot pipeline in an appropriate backend or CI workflow. Do not blindly carry browser-only dependencies into the native app.

## Preservation and licensing

- Keep all seeNEMA Cinema source integrations and platform-specific implementations, including plugin/add-on runtime and source fallback.
- Keep iPMan's channel IDs, playlist source definitions, snapshot semantics, health-check behavior, channel metadata, persistence concepts and automated workflows.
- Preserve the original GPL-3.0 seeNEMA licence, the original MIT iPMan licence and copyright/permission notice, and all upstream/third-party notices. Audit dependencies, assets, stream-source provenance and redistribution rights before release.
- A channel catalogue entry or public playlist URL is not proof that the stream is rights-cleared or permanently available.
- Keep both source repositories intact throughout migration. No deletion is part of this work.

## Validation and release gates

1. Complete file-level inventories of both repositories, dependencies, platform source sets, configuration, workflows and tests.
2. Define native module boundaries and platform playback adapters from inspected code.
3. Port Live TV domain, playlist ingestion, sync and persistence.
4. Build native Live TV screens with the canonical seeNEMA design system.
5. Run Cinema regression tests and Live TV parsing/state/health tests independently.
6. Verify mode isolation, playback, responsive layout, focus/remote navigation and persistence on supported targets.
7. Verify build artifacts and the actual deployment target before switching release links.
8. Replace the repository release link only after the new deployment/artifact is verified. Keep seeNEMA as an intact archive/recovery source unless a later archive action is explicitly approved.

This document is a migration contract, not a claim that the integration or tests are complete.
