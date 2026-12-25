# Vlox Production Worker Bundling Qualification Log

## Failure evidence

The deployed official profile used Vlox 0.0.86 and Vlox Babylon 0.0.65. Babylon renderer initialization completed, but the world and generator workers emitted errors before StartRenderer could synchronize them. Startup remained at 20% (Waiting For Threads) and timed out.

The failure occurred before world generation, radius tuning, shared-memory qualification, or renderer task sequencing. Therefore those settings were not the first suspects.

## Root cause

The parent created the world and generator worker URLs in intermediate URL variables, modified each URL's query string, and then passed the variables to new Worker(). Vite's production worker bundler relies on a statically analyzable new Worker(new URL('./worker-entry.js', import.meta.url), { type: 'module' }) expression. The variable-based construction prevented reliable worker entry discovery/emission for the Pages build.

## Correction

- Put each worker entry URL directly inside its new Worker(new URL(..., import.meta.url), ...) constructor.
- Pass the selected test profile through the standard Worker name option instead of a dynamic query string.
- Read the profile from self.name inside the world and generator worker.
- Include worker name, message, filename, line, and column in worker error diagnostics.
- Replace the stale Vlox smoke test, which expected an obsolete heading and obsolete button-based interface, with a production-preview test that waits for the actual compatibility page to report a rendered world and verifies there are no worker startup errors.

## Qualification boundary

This correction targets production worker discovery and startup. A passing local Vite preview test proves the emitted worker chunks load in that test environment. It does not, by itself, prove public Pages deployment, Android performance, long-duration streaming, collision, or final-game suitability. Those require separate checks.
