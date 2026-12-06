# @igrajs/core — Architecture Deep-Dive

Central package of IGRAjs: the runtime that executes sketches, the `igra` CLI, the Vite-based dev/build server, the plugin/resource system, and all shared utilities.

**Package facts:** `@igrajs/core` v1.0.0-alpha.0 · ESM · main `dist/src/index.js` · CLI bin `igra` → [bin/run.js](bin/run.js) · exports map TS source paths (`./src/index.ts`, `./config`, wildcard subpaths) · build = SWC transpile (no typecheck), watch = `tsc -w`.

**Notable dependencies:** Vue 3 + Tweakpane (UI), three.js + p5 + canvas-sketch-util (graphics), Tone.js (audio lib), Socket.IO + NestJS (server pieces), Vite + tree-sitter + CAC + Chokidar (tooling).

## The two worlds

Code in this package runs in two different runtimes. Keep the boundary clean:

| World               | Folders                                                                                                                                                                                                | Runs in |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| **Server/CLI**      | [src/execute/](src/execute/), [src/cli/](src/cli/), [src/file.ts](src/file.ts), [src/json.ts](src/json.ts)                                                                                             | Node.js |
| **Browser runtime** | [src/runtime/](src/runtime/), [src/art/](src/art/), [src/math/](src/math/), [src/extensions/](src/extensions/), [src/dom.ts](src/dom.ts), [src/mouse.ts](src/mouse.ts), [src/device.ts](src/device.ts) | Browser |

## Directory map

### Top-level `src/` files

| File                                                  | Purpose                                                                                 |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------- |
| [index.ts](src/index.ts)                              | Barrel: public API (`sketch()`, `SketchContext`, runtime/classes, global types)         |
| [global.ts](src/global.ts)                            | Declares globals `ASSETS`, `CONFIG`, `DEFAULTS` (injected via Vite `define`)            |
| [const.ts](src/const.ts)                              | `PACKAGE`, `IGRA_ASSETS` (`_igra`), `IGRA_WORKLETS` — ⚠️ carries `//@ts-nocheck`        |
| [defaults.ts](src/defaults.ts)                        | `d()` deep-merge with array/exclusion support (lodash-based)                            |
| [array.ts](src/array.ts) / [object.ts](src/object.ts) | Generative-art helpers: `average`, `shuffle`, `distinct`, `diffObjects`, `mapObject`, … |
| [regex.ts](src/regex.ts)                              | Wildcard→RegExp, `matchInArray` — used for sketch discovery & path matching             |
| [merge.ts](src/merge.ts)                              | `mergeToOrigin`, `mergeWithArrays` — config merging semantics                           |
| [file.ts](src/file.ts)                                | `dirIndexObject()` builds the `ASSETS` tree; path sanitizing (Node-side)                |
| [json.ts](src/json.ts)                                | JSON read/write helpers                                                                 |
| [device.ts](src/device.ts)                            | `getDevice(s)` — mic/webcam enumeration                                                 |
| [dom.ts](src/dom.ts)                                  | jQuery-based DOM event promises (`documentReady`, `onKeyUp`, …)                         |
| [mouse.ts](src/mouse.ts)                              | Global `isMouseDown` state                                                              |
| [misc.ts](src/misc.ts)                                | `wait`, `promisedTimeout`, `getNetworkIp`, …                                            |
| [worker.ts](src/worker.ts)                            | `createScriptWorker` / `createRenderWorker`                                             |
| [mem.ts](src/mem.ts)                                  | ⚠️ **Dead** — fully commented out                                                       |
| [index.html](src/index.html)                          | Vite MPA template; one-shot sketch boot registration; `UPDATE_SKETCH_HMR` hook          |

### Subdirectories

| Dir                            | Role                                                                                                                                                     |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [config/](src/config/)         | `Config`/`InlineConfig` types, `defineConfig()` identity helper, default config (port 1337, Vite plugins, headers)                                       |
| [execute/](src/execute/)       | `ExecutionContext` orchestrator, Vite setup (`vite.ts`), build fingerprinting, action mappings, TS import (`importTS` via tsx), `multipleAssets/` plugin |
| [cli/](src/cli/)               | CAC command registration (`dev`, `run`, `raw`, `static`, `build`, `rebuild`, `embed`, create), common option helpers                                     |
| [runtime/](src/runtime/)       | The sketch engine — see below                                                                                                                            |
| [internal/](src/internal/)     | `types/plugins` + `types/extensions` (the extensibility API), `banner.ts` (figlet), `logger.ts` (chalk)                                                  |
| [resources/](src/resources/)   | `Resource` base + `AudioResource` / `VideoResource` / `ImageResource` loaders                                                                            |
| [types/](src/types/)           | `SketchSettings`, `SketchPaths`, `SketchPreset`, `RenderContext`, `Renderer`, `Primitive`, `Updatable`                                                   |
| [extensions/](src/extensions/) | Prototype monkey-patches (Number, String, Canvas, MediaStream, …) via side-effect imports                                                                |
| [art/](src/art/)               | Color/style system (`Color`, gradients, `applyStyle`/`applyStrokeStyle`)                                                                                 |
| [math/](src/math/)             | Lerp/easing, noise, scale/range, vectors; `equations/` is a stub                                                                                         |

## Key flows

### 1. CLI boot → dev server

`bin/run.js` (node + tsx/esm) → [cli/index.ts](src/cli/index.ts) builds the CAC CLI → command action → [execute/actions.ts](src/execute/actions.ts) → `ExecutionContext.init()`.

`ExecutionContext.load()` order (matters — don't reorder casually):

1. `loadConfig()` — find `igra.config.{ts,js,json}` or `--config` flag; TS parsed via `importTS()` (tsx); merged into `InlineConfig` defaults; snapshot kept as `baseConfig`
2. `loadPaths()` → `setDevConfig()` → `setConfigOverrides()` → `setFlagConfig()`
3. `loadSketches()` — each subdir of the sketches dir with an `index|main|<name>.{ts,js}` entry is a sketch
4. `validate()` — required paths exist
5. `configureVite()` in [src/execute/vite.ts](src/execute/vite.ts) adds the asset, Tailwind, Vue SFC/JSX, and MPA plugins; resolves a shared Vue runtime from core and configures server roots; and wires resolved-config, sketch-argument HMR, and response-header hooks.
6. `setEnvVars()` — defines `CONFIG`, `DEFAULTS`, and builds `ASSETS` via `dirIndexObject()`

Then `runDevServer()` / `runServer()` / `build()` / `buildStandalone()`. Builds skip only when the scoped input metadata fingerprint matches and `outDir/index.html` exists; fingerprints are cached under the OS temp directory. Chokidar watchers on sketches/assets/config trigger reload.

### 2. Sketch definition → render loop

User code: `export default sketch(settings, lifeFunc, options)`.

1. [sketch()](src/runtime/sketch.ts) merges `settings` with `SketchSettings` defaults + global `DEFAULTS`, merges `options` with `SketchOptions` defaults, creates a `SketchContext`, and registers its execute callback when `options.boot`. The HTML bootstrap invokes it once without polling; module initialization failures are shown, and pages without an auto-boot sketch hide the loader and display an informational message.
2. `SketchContext` ([runtime/class/SketchContext.ts](src/runtime/class/SketchContext.ts)) is the container: `settings`, `options`, `store` (SketchStore), `life` (SketchLife), `runtime` (SketchRuntime), `ui`. `SketchContext.current` is the global handle; `window.IGRA` exposes it for devtools.
3. `SketchLife.init()` calls `lifeFunc(props)`; a returned function is wrapped as `{ render: fn }`. Supported callbacks: `render`, `resize`, `start`, `end`, `clean`.
4. `SketchLife.execute()` → DOM ready → `SketchRuntime.init()` (plugins, resources, libs THREE/Tone/p5) → `SketchRuntime.start()` (first render + loop + hotkeys).
5. Props passed to `lifeFunc`: `RenderContext` (canvas, 2D context, width/height, `renderCount`, `deltaTime`), settings, plugin APIs, resources, and lifecycle helpers (`preload`, `on`, `onKey`, `update`, `set`, `attach`, `create`).

### 3. Plugin system

[internal/types/plugins/Plugin.ts](src/internal/types/plugins/Plugin.ts): `Plugin<TAPI, TOptions>` extends `ExtensionFactory`.

Contract: `name`, `defaults`, `options`, optional `paths: SketchPaths` (Tweakpane bindings/breaking/ignore), optional `resourceType`, `init(context)`, `createInstance(context) → TAPI`.

- Resources ([resources/](src/resources/)) also extend `ExtensionFactory`; a plugin declaring `resourceType = AudioResource` gets matching resource instances wired by the runtime.
- The instance (`TAPI`) is injected into sketch props under the plugin's `name` (`props.audio`).
- `SketchSettings<TPlugins, TResources>` generics make settings/props type-safe from the declared plugins.
- Real implementations: `audio/` (`AudioPlugin`) and `body/` (`BodyRecognitionPlugin`) packages — see their AGENTS.md.

### 4. HMR

[execute/vite.ts](src/execute/vite.ts) uses **tree-sitter** to rewrite the first `sketch()` call in each dev entry. The entry boots on its first evaluation and routes subsequent HMR evaluations to `window.UPDATE_SKETCH_HMR(...)`, using Vite's per-page hot data; `SketchRuntime.updateSketchHMR()` swaps the callback without a full reload. Settings-object HMR is **not** finished ([SketchRuntime.ts:288](src/runtime/class/SketchRuntime.ts#L288)).

### 5. Globals injection

Vite `define` → `ASSETS` (asset tree from `dirIndexObject`), `CONFIG` (`baseConfig`), `DEFAULTS` (config defaults). Declared in [global.ts](src/global.ts); consumed by sketches without imports. `ASSETS` is typed `any`.

### 6. Prototype extensions

[extensions/](src/extensions/) patches native prototypes (e.g. `Number.prototype.map`, canvas helpers) and is loaded via **side-effect imports** — including from [object.ts](src/object.ts) and [regex.ts](src/regex.ts). Consumers downstream (e.g. `@igrajs/audio`) rely on these patches. Treat as load-bearing, order-sensitive global state.

### 7. Vue runtime interface

[UI.ts](src/runtime/ui/UI.ts) mounts [Shell.tsx](src/runtime/ui/vue/Shell.tsx) at the start of runtime initialization. The [vue/](src/runtime/ui/vue/) folder separates the shell, menu bar, status bar, and notifications into typed Vue TSX components. [useShellVisibility.ts](src/runtime/ui/vue/useShellVisibility.ts) owns the synchronized full-height bar reveal, startup preview, keyboard behavior, and cleanup. Styles live in [scss/](src/runtime/ui/scss/), split into shell, bars, and notification partials. TypeScript preserves JSX for Vite's official Vue JSX plugin; SWC builds use Vue's JSX runtime (under SWC's `react` transform option, but no React runtime is used). The overlay does not own or restyle the canvas or Tweakpane controls. Visible bars set `--igra-menu-inset` / `--igra-status-inset` so existing panes remain usable without resizing the canvas, and the `igra-bars-visible` root class also reveals the main and first subpane. `SketchPane` owns left/right 20-pixel edge-reveal listeners independently of Vue. Runtime metadata is sampled into shallow reactive state, never by proxying the runtime or settings. `UI.dispose()` removes the app, interval, listeners, insets, and shared reveal class; mounting another UI disposes the prior one.

[index.html](src/index.html) owns a startup notification bridge (`window.igraMessages`): a native fallback renders before Vue is available, then a subscription transfers messages to the shell. Module-load errors therefore remain visible even if Vue cannot load. `showMessage` updates by ID and treats content as plain text.

Diagnostics is a non-modal Vue inspector in [DiagnosticsDialog.tsx](src/runtime/ui/dialogs/DiagnosticsDialog.tsx), sampled every 250 ms only while open. [RuntimeDiagnostics](src/runtime/diagnostics.ts) owns a 600-draw ring buffer, CPU/cadence statistics, registered extension states and up to 50 errors. The render wrapper records actual draws in `finally` and rethrows failures. Playback transitions and visibility changes break cadence; restart resets measurements. Still/paused sketches retain their latest CPU cost. The shell status bar uses the same measurements rather than animation-frame deltas. [diagnosticsReport.ts](src/runtime/ui/diagnosticsReport.ts) allowlists report fields and omits identity/error details unless explicitly opted in. UI disposal removes inspector timers and error/visibility listeners.

## Conventions

- Barrel `index.ts` everywhere; `.js` suffixes on relative imports.
- `*.options.ts` = type + defaults (+ `SketchPaths`); `*.types.ts` = shared types.
- `d()` / `mergeWithArrays` for all config merging — never raw `Object.assign`.
- Settings are plain serializable objects (UI-bindable, preset-able), not class instances.
- `Renderer` base class ([types/class/](src/types/class/)) for periodic browser-side tasks (used by `@igrajs/body`).
- Build is SWC: **type errors do not fail builds** — rely on `tsc -w` / Problems panel.

## Assets

[assets/](assets/) is served under `/_igra/`: favicons, FontAwesome, figlet fonts (used by [internal/banner.ts](src/internal/banner.ts)), global SCSS (imported by [runtime/index.ts](src/runtime/index.ts)), workers, audio worklets.

## Quick lookup

| To change…                   | Go to                                                                                                                  |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Sketch lifecycle/render loop | [runtime/class/SketchRuntime.ts](src/runtime/class/SketchRuntime.ts), [SketchLife.ts](src/runtime/class/SketchLife.ts) |
| Config discovery/merge       | [execute/ExecutionContext.ts](src/execute/ExecutionContext.ts) + [config/](src/config/)                                |
| CLI commands                 | [cli/commands/](src/cli/commands/)                                                                                     |
| Plugin contract              | [internal/types/plugins/Plugin.ts](src/internal/types/plugins/Plugin.ts)                                               |
| Tweakpane bindings schema    | `SketchPaths` in [types/sketch/](src/types/sketch/)                                                                    |
| Asset globals                | `setEnvVars()` in ExecutionContext + [file.ts](src/file.ts) `dirIndexObject`                                           |
| HMR rewriting                | [vite.ts](src/execute/vite.ts) (`createSketchArgHmrPlugin` / `modifySketchCode`)                                       |

Known bugs and improvement plan: [IMPROVEMENTS.md](IMPROVEMENTS.md).
