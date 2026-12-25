# Technology Lab Investigation Playbook

Status: active project procedure
Applies to: all SPC engine, renderer, asset, voxel, physics, navigation and tooling evaluations.

## Why this exists

Technology investigations must leave behind a reproducible trail, not only a working demo or a chat summary. Record the reasoning that led to a result so future work can reproduce the success without repeating failed guesses.

## Required investigation record

For every material experiment, record:

1. **Question and decision gate** — the exact capability being tested and what would count as success.
2. **Baseline** — known-good upstream example, package versions, configuration, browser/runtime and starting commit.
3. **Assumptions** — list them explicitly as unverified until measured.
4. **Hypotheses** — one suspected cause per hypothesis where practical.
5. **Controlled changes** — vary one factor at a time; retain the baseline as a control.
6. **Instrumentation** — collect actual output evidence, not just a page-load or worker acknowledgement.
7. **Negative controls** — deliberately invalid or reduced settings should fail in the expected way.
8. **Results** — include exact profile, configuration, run ID, commit SHA, logs/artifacts, geometry counts, timing, errors and test outcome.
9. **Interpretation** — separate observations from causal conclusions and unresolved uncertainty.
10. **Reproduction recipe** — exact commands, workflow, browser route and steps.
11. **Decision** — accepted, candidate, rejected, blocked or needs more evidence. Never turn a promising prototype into an adopted production dependency by implication.
12. **Next experiment** — one concrete next test that closes the largest remaining uncertainty.

## Standard debugging sequence

1. Reproduce the failure with a minimal, isolated test.
2. Locate the closest official upstream example that is known to work.
3. Compare imports, package versions, worker startup, initialization order, default configuration, task protocol, data registration and render loop.
4. Restore upstream defaults before introducing optimizations.
5. Change one variable at a time and retain a known-good control.
6. Use strict output checks (for example, non-skybox meshes with nonzero vertices) rather than superficial "ready" flags.
7. Test both positive and negative cases.
8. When a cause is isolated, fix it at the narrowest layer.
9. Run the complete suite and a repeat test.
10. Record the successful sequence and why previous attempts failed.

## Evidence quality rules

- Distinguish **page loaded**, **worker started**, **task acknowledged**, **data generated**, **geometry meshed**, **geometry rendered**, and **interactive behavior verified**. These are separate milestones.
- A test suite can pass while negative profiles intentionally fail. State what each assertion means.
- Record exact package versions from lock/package files; do not rely on memory or floating "latest" versions.
- Separate CI desktop Chromium evidence from user-device evidence.
- For performance comparisons, use a fixed warm-up and observation window, stable workload/camera/seed, repeated runs and order balancing where feasible.
- Report frame-time percentiles and errors in addition to average FPS.
- A first visible mesh is not a settled generation result. Use a fixed observation window for candidate comparisons.
- Do not claim a causal explanation from a multi-variable change. Follow a promising result with controlled isolation.
- Preserve screenshots, structured diagnostic JSON and workflow artifacts where available.
- Record uncertainty, missing metrics and any limitations in the report.

## Tooling and workflow conventions

- Repository: `komfypools/Space-Pimp-Commander`.
- Isolated technology work: `technology-lab/glb-voxel-pipeline`.
- Production branch: `main`; do not modify, merge into, or deploy over it without explicit user authorization.
- Package manager and scripts are defined in `package.json`; commit the lockfile with dependency changes.
- Build validation: GitHub Actions `build.yml`.
- Technology/browser validation: GitHub Actions `technology-lab.yml` and Playwright config `playwright.technology-lab.config.ts`.
- Local commands (from repo root):
  - `npm ci`
  - `npm run build`
  - `npx playwright test --config=playwright.technology-lab.config.ts`
  - `npm run benchmark:margo-voxelize`
- Use the exact workflow command and artifact names in each experiment log. The commands above are the current baseline; update this list when scripts change.
- Browser tests should capture console errors, page errors, worker errors, structured runtime diagnostics and screenshots where useful.
- A GitHub Actions artifact is evidence, not a public preview URL. A branch is not automatically published by GitHub Pages.

## Living documentation responsibilities

- `docs/TECHNOLOGY_LAB.md`: architecture, scope, candidate status and broad decision gates.
- `docs/TECHNOLOGY_LAB_PLAYBOOK.md`: repeatable investigation and tooling procedure (this file).
- `docs/VOXEL_CANDIDATE_BENCHMARK.md`: cross-candidate compatibility and test status.
- `docs/VLOX_QUALIFICATION_LOG.md`: Vlox-specific root cause, exact experiments, evidence and current limits.
- `BENCHMARK_HISTORY.md`: device-side performance results; do not mix with CI results.
- `docs/CODE-PROVENANCE.md`: external code provenance and license review.

Every material experiment should update the relevant log in the same branch/commit series as the implementation. Keep a short "current status / next action" section near the top so a future session can resume quickly.

## Static-page publication checks

For every standalone lab page, verify all of the following before calling it published or usable:

1. The HTML file is included in the Vite multi-page `build.rollupOptions.input` list.
2. The referenced module entry file exists at the exact case-sensitive path.
3. The Pages deployment workflow watches the HTML path as well as the associated source paths.
4. The built `dist` contains the HTML page and its emitted JS chunks.
5. A browser test opens the exact deployed URL and confirms the expected UI, application-ready state, rendered canvas/geometry, and no page or console errors.

A successful source-level Playwright test on a feature branch does not prove that GitHub Pages is serving that branch. Keep public deployment status distinct from branch CI status.
