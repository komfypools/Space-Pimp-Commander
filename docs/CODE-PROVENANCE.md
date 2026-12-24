# Code provenance and review status

Updated: 2026-12-24

This file records code that ChatGPT did not author and does not yet recognize as independently reviewed. The user identified the changes below as Grok's work. This is a provenance marker, **not** a judgment that the code is wrong.

## Grok-authored / not independently reviewed by ChatGPT

Changes introduced after ChatGPT's known commit `b83afa64ab97b0a6fe3e2f36b631642f0c7001f2`, through main HEAD `1ab35789aa9adc3567b98b890025fe44bd945569`:

- `src/rendering/quality.ts` — new device-aware rendering presets and static-scene freezing helpers.
- `src/main.ts` — mobile/E2E quality settings wired into the playable game; terrain and mountain parameters now depend on the quality preset.
- `scripts/wire-mobile-quality.py` — source-rewriting script that modifies `src/main.ts`.
- `scripts/fix-campaign-progression.py` — source-rewriting script that modifies `combined-frontier.html`.
- `combined-frontier.html` — Grok's campaign progression, shadow initialization, and mobile FX changes are mixed into this file. The exact changed sections should be treated as Grok-authored until reviewed.
- `.github/workflows/wire-mobile-quality.yml` — manually dispatched workflow that runs the mobile wiring script and pushes to `main`.
- `.github/workflows/fix-campaign-progression.yml` — manually dispatched workflow that runs the campaign patch script and pushes to `main`.
- `.github/workflows/apply-mobile-combined-frontier.yml` — manually dispatched workflow that patches mobile FX defaults in `combined-frontier.html` and pushes to `main`.

## Review status

- These files and changes are **recognized as Grok's contributions**, but their behavior has not been fully audited by ChatGPT.
- No claim is made that they pass runtime validation.
- The mobile quality presets and benchmark campaign progression changes may be useful; preserve them unless a concrete conflict or defect is demonstrated.
- The source-rewriting workflows are not part of the benchmark's runtime architecture. Avoid adding more patch-generating workflows as a substitute for directly editing and reviewing the benchmark code.
- The existing browser test failures are recorded separately; do not let building or auditing a test harness displace work on the combined benchmark itself.

## Working rule

When a change is not authored or independently understood by ChatGPT, identify it here as unreviewed rather than silently treating it as known code. Update this record as those sections are reviewed or changed.
