# @igrajs/core — Architecture Deep-Dive

Central package of IGRAjs: the runtime that executes sketches, the `igra` CLI, the Vite-based dev/build server, the plugin/resource system, and all shared utilities.

**Package facts:** `@igrajs/core` v1.3.7 · ESM · main `dist/core/src/index.js` · CLI bin `igra` → [bin/run.js](bin/run.js) · exports map TS source paths (`./src/index.ts`, `./config`, wildcard subpaths) · build = SWC transpile (no typecheck), watch = `tsc -w`.

**Notable dependencies:** React 19 + Blueprint 6 + FlexLayout + Tweakpane (UI), three.js + p5 + canvas-sketch-util (graphics), Tone.js (audio lib), Socket.IO + NestJS (server pieces), Vite + tree-sitter + CAC + Chokidar (tooling).

## The two worlds

Code in this package runs in two different runtimes. Keep the boundary clean:

| World | Folders | Runs in |
| --- | --- | --- |
| **Server/CLI** | [src/execute/](src/execute/), [src/cli/](src/cli/), [src/file.ts](src/file.ts), [src/json.ts](src/json.ts) | Node.js |
| **Browser runtime** | [src/runtime/](src/runtime/), [src/art/](src/art/), [src/math/](src/math/), [src/extensions/](src/extensions/), [src/dom.ts](src/dom.ts), [src/mouse.ts](src/mouse.ts), [src/device.ts](src/device.ts) | Browser |

## Directory map

### Top-level `src/` files

| File | Purpose |
| --- | --- |
| [index.ts](src/index.ts) | Barrel: public API (`sketch()`, `SketchContext`, runtime/classes, global types) |
| [global.ts](src/global.ts) | Declares globals `ASSETS`, `CONFIG`, `DEFAULTS` (injected via Vite `define`) |
| [const.ts](src/const.ts) | `PACKAGE`, `IGRA_ASSETS` (`_igra`), `IGRA_WORKLETS` — ⚠️ carries `//@ts-nocheck` |
| [defaults.ts](src/defaults.ts) | `d()` deep-merge with array/exclusion support (lodash-based) |
| [array.ts](src/array.ts) / [object.ts](src/object.ts) | Generative-art helpers: `average`, `shuffle`, `distinct`, `diffObjects`, `mapObject`, … |
| [regex.ts](src/regex.ts) | Wildcard→RegExp, `matchInArray` — used for sketch discovery & path matching |
| [merge.ts](src/merge.ts) | `mergeToOrigin`, `mergeWithArrays` — config merging semantics |
| [file.ts](src/file.ts) | `dirIndexObject()` builds the `ASSETS` tree; path sanitizing (Node-side) |
| [json.ts](src/json.ts) | JSON read/write helpers |
| [device.ts](src/device.ts) | `getDevice(s)` — mic/webcam enumeration |
| [dom.ts](src/dom.ts) | jQuery-based DOM event promises (`documentReady`, `onKeyUp`, …) |
| [mouse.ts](src/mouse.ts) | Global `isMouseDown` state |
| [misc.ts](src/misc.ts) | `wait`, `promisedTimeout`, `getNetworkIp`, … |
| [worker.ts](src/worker.ts) | `createScriptWorker` / `createRenderWorker` |
| [mem.ts](src/mem.ts) | ⚠️ **Dead** — fully commented out |
| [index.html](src/index.html) | Vite MPA template; BOOT polling; `UPDATE_SKETCH_HMR` hook |

### Subdirectories

| Dir | Role |
| --- | --- |
| [config/](src/config/) | `Config`/`InlineConfig` types, `defineConfig()` identity helper, default config (port 1337, Vite plugins, headers) |
| [execute/](src/execute/) | `ExecutionContext` orchestrator, action mappings, TS import (`importTS` via tsx), `multipleAssets/` Vite plugin |
| [cli/](src/cli/) | CAC command registration (`dev`, `run`, `raw`, `static`, `build`, `rebuild`, `embed`, create), common option helpers |
| [runtime/](src/runtime/) | The sketch engine — see below |
| [internal/](src/internal/) | `types/plugins` + `types/extensions` (the extensibility API), `banner.ts` (figlet), `logger.ts` (chalk) |
| [resources/](src/resources/) | `Resource` base + `AudioResource` / `VideoResource` / `ImageResource` loaders |
| [types/](src/types/) | `SketchSettings`, `SketchPaths`, `SketchPreset`, `RenderContext`, `Renderer`, `Primitive`, `Updatable` |
| [extensions/](src/extensions/) | Prototype monkey-patches (Number, String, Canvas, MediaStream, …) via side-effect imports |
| [art/](src/art/) | Color/style system (`Color`, gradients, `applyStyle`/`applyStrokeStyle`) |
| [math/](src/math/) | Lerp/easing, noise, scale/range, vectors; `equations/` is a stub |

## Key flows

### 1. CLI boot → dev server

`bin/run.js` (node + tsx/esm) → [cli/index.ts](src/cli/index.ts) builds the CAC CLI → command action → [execute/actions.ts](src/execute/actions.ts) → `ExecutionContext.init()`.

`ExecutionContext.load()` order (matters — don't reorder casually):

1. `loadConfig()` — find `igra.config.{ts,js,json}` or `--config` flag; TS parsed via `importTS()` (tsx); merged into `InlineConfig` defaults; snapshot kept as `baseConfig`
2. `loadPaths()` → `setDevConfig()` → `setFlagConfig()` → `setConfigOverrides()`
3. `loadSketches()` — each subdir of the sketches dir with an `index|main|<name>.{ts,js}` entry is a sketch
4. `validate()` — required paths exist
5. `assetDirsPlugin()` → `uiPlugins()` (React/Tailwind/Blueprint) → `multiPageAppPlugin()` (one Vite MPA route per sketch)
6. `viteHooks()` → `sketchArgHMR()` → `serverHeadersHook()` → `initReactPaths()`
7. `setEnvVars()` — defines `CONFIG`, `DEFAULTS`, and builds `ASSETS` via `dirIndexObject()`

Then `runDevServer()` / `runServer()` / `build()` / `buildStandalone()`. Chokidar watchers on sketches/assets/config trigger reload.

### 2. Sketch definition → render loop

User code: `export default sketch(settings, lifeFunc, options)`.

1. [sketch()](src/runtime/sketch.ts) merges `settings` with `SketchSettings` defaults + global `DEFAULTS`, merges `options` with `SketchOptions` defaults, creates a `SketchContext`, and exposes `window.BOOT` when `options.boot`.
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

[execute/](src/execute/) `sketchArgHMR()` + `modifySketchCode()` use **tree-sitter** to parse edited sketch entries and rewrite `sketch()` calls into `window.UPDATE_SKETCH_HMR(...)`; `SketchRuntime.updateSketchHMR()` swaps the callback without a full reload. Settings-object HMR is **not** finished ([SketchRuntime.ts:288](src/runtime/class/SketchRuntime.ts#L288)).

### 5. Globals injection

Vite `define` → `ASSETS` (asset tree from `dirIndexObject`), `CONFIG` (`baseConfig`), `DEFAULTS` (config defaults). Declared in [global.ts](src/global.ts); consumed by sketches without imports. `ASSETS` is typed `any`.

### 6. Prototype extensions

[extensions/](src/extensions/) patches native prototypes (e.g. `Number.prototype.map`, canvas helpers) and is loaded via **side-effect imports** — including from [object.ts](src/object.ts) and [regex.ts](src/regex.ts). Consumers downstream (e.g. `@igrajs/audio`) rely on these patches. Treat as load-bearing, order-sensitive global state.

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

| To change… | Go to |
| --- | --- |
| Sketch lifecycle/render loop | [runtime/class/SketchRuntime.ts](src/runtime/class/SketchRuntime.ts), [SketchLife.ts](src/runtime/class/SketchLife.ts) |
| Config discovery/merge | [execute/ExecutionContext.ts](src/execute/ExecutionContext.ts) + [config/](src/config/) |
| CLI commands | [cli/commands/](src/cli/commands/) |
| Plugin contract | [internal/types/plugins/Plugin.ts](src/internal/types/plugins/Plugin.ts) |
| Tweakpane bindings schema | `SketchPaths` in [types/sketch/](src/types/sketch/) |
| Asset globals | `setEnvVars()` in ExecutionContext + [file.ts](src/file.ts) `dirIndexObject` |
| HMR rewriting | `sketchArgHMR()` / `modifySketchCode()` in [execute/](src/execute/) |

Known bugs and improvement plan: [IMPROVEMENTS.md](IMPROVEMENTS.md).
