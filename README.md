# @igrajs/core

The core of **IGRAjs**, a creative-coding framework for interactive visuals and generative art. Contains the sketch runtime, the `igra` CLI, a Vite-powered dev server with HMR, and the plugin/resource system that feature packages (like `@igrajs/audio` and `@igrajs/body`) build on.

## Install

```bash
pnpm add @igrajs/core@next
```

## Quick start

Create a project without globally installing the CLI:

```bash
npm create igra@next my-project -- --language ts --template audio --install
```

Until a stable release is published, use `npm create igra@next` for interactive
creation, or `--language js` for JavaScript.
Forward generator flags after `--`. The initializer requires the published
`create-igra` package and a matching core release.

Project creation includes a root `AGENTS.md` with IGRA guidance. Use
`--ide vscode|cursor|windsurf|jetbrains|none` to select editor configuration.
Without the flag, a recognizable integrated terminal is detected; otherwise
interactive creation asks, and non-interactive creation adds no editor-specific
files. VS Code, Cursor, and Windsurf share launch configurations, while
JetBrains receives npm run configurations. `--ide` applies only to projects.

A sketch project has an `igra.config.ts`:

```ts
import { defineConfig } from '@igrajs/core/config';

export default defineConfig({
  mainSketch: 'mySketch',
});
```

And a sketch is a folder with an entry file:

```ts
import { sketch } from '@igrajs/core';

export default sketch(
  { name: 'My Sketch', background: '#000000', animate: true },
  ({ width, height }) => {
    // setup — runs once
    return ({ time, context }) => {
      // render — runs every frame
      const { d2 } = context;
      d2.fillStyle = 'white';
      d2.fillRect(width / 2 - 50, height / 2 - 50, 100, 100);
    };
  },
);
```

Run it:

```bash
igra dev          # dev server with hot reload (default port 1337)
igra run          # production server
igra build        # build the project
igra dev body-recognition --port 1347 --strictPort
```

### Best-effort SVG stills

Set `svg: true` in sketch settings before startup to mirror calls made through
the sketch's 2D context. Choose **Export > SVG image** to export the captured
drawing, or capture a newly rendered frame when capture is off. Export the
continuously captured drawing without rerendering by calling
`window.IGRA.downloadSvg()` (or `window.IGRA.serializeSvg()` to obtain a
string). Both warn on export; detected unsupported operations and mirroring
errors are also reported in the console. Export before initialization, or
without SVG capture, throws. For animated sketches, the menu export pauses
playback and captures a newly rendered frame without changing settings.
Drawing accumulated over previous frames may not appear in that SVG. Playback
can be resumed normally.

This is not a pixel-perfect canvas conversion. WebGL, p5 drawing, calls through
other context references, `Path2D`, pixel writes, compositing, filters, shadows,
and partial clears may be missing or inaccurate. Images may be embedded as
rasters. Adapt the sketch to supported vector operations; there is no raster
fallback. Capture is reset on canvas dimension changes and capped at 50,000
mirrored operations to limit recording growth; a complete identity-transform
clear resets the counter. Once the cap is reached, export reports incomplete
capture. Assigning the same canvas dimensions can clear the canvas without
being detected.

### Sketch menu

The top-edge menu provides settings document save/load, presets, undo/redo,
restart and restore, raster and SVG image exports, video recording, fullscreen,
and system settings dialogs. The right-hand sketch pane continues to expose
sketch-specific controls; configured custom subpanes are retained. The Settings,
Plugins and Resources dialogs use form controls, not Tweakpane, while
honoring existing binding metadata. The Settings menu opens the General,
Plugins and Resources dialogs. Settings categories and plugin and resource
instances have individual tabs, and bounded numeric controls offer sliders alongside precise numeric entry.
Drag dialog title bars to reposition them. Edits are staged until Apply or OK;
Cancel and Escape discard them. Applying a conflicting external edit is rejected.
Menu confirmations, selections and prompts use matching application dialogs.
Choose **View > Diagnostics** or press **Ctrl+Shift+D** for a live, draggable
runtime inspector. It does not block canvas interaction or pause playback.
Actual FPS counts draws rather than animation-frame positions, so looping and
time scaling do not distort it. A compact FPS history sparkline sits beside the
status-bar count instead of occupying the sketch's Tweakpane. It shows up to ten
seconds of measured cadence, preserves gaps, holds and dims when paused, and
uses a dashed reference line when animation FPS is configured.
CPU mean/p95 timing and cadence p95 are separate;
CPU timing covers the runtime draw callback, not GPU completion or background
plugin processing. Set animation FPS to define a CPU frame budget.

Diagnostics retains up to 600 draws and 50 recent errors. Live statistics use
the last two seconds; still and paused sketches retain their latest draw cost.
Playback and tab-visibility changes break cadence measurements, and restarting
resets render metrics. Registered plugins/resources show initialization,
disabled, ready or failed states; ready is not a device-health guarantee.
Browser errors and unhandled rejections are captured while the UI is mounted.
Console-only messages are not intercepted.

**Freeze** holds the inspector snapshot without pausing the sketch; **Reset
metrics** clears measurements without restarting it. **Copy report** and
**Export JSON** produce a versioned report with browser/runtime metadata and
bounded timing history. Reports omit sketch/extension names, seed and raw error
text by default. Opt into private details only after reviewing them for private
URLs or identifiers. Arbitrary settings, resource URLs and device IDs are never
collected separately. Clipboard and file-save failures are reported explicitly.

Built-in properties such as `animate`, `svg` (shown as Capture SVG), `seed`,
and `background` belong to Settings rather than the sketch pane. WebGL (`gl`)
is configured in code only.
The legacy `vertical` flag is displayed read-only because the runtime does not
currently use it; use `dimensions.orientation` instead.

The Settings dialog groups canvas width, height, orientation, resolution and
units together. Choose an A-series or common North American page size, or enter
custom dimensions. Switching between pixels, millimeters, centimeters, inches,
points and picas converts the dimensions and bleed using the current pixels per
inch; pixel values are rounded. A page-size, orientation or unit change is one
undoable operation. Full screen sets both dimensions to zero to use the viewport;
uncheck it to enter positive dimensions.

The video export dialog contains the recording format, supported codec, frame
rate, video and audio bitrates, audio sample rate, and audio inclusion. Choices
apply to that recording only; canceling leaves settings unchanged. Available
formats and codecs depend on the browser. An FPS of zero uses the animation
frame rate, or 60 FPS if none is configured.

Settings and presets use separate, versioned JSON documents. Imported files
must match the sketch name and current settings structure. Loading settings
applies the document over the original settings without changing presets.
**Save preset** stores only changes from the original settings; applying a
preset changes only its included fields, replacing arrays as whole values.
Deleted or newly added settings cannot be represented in a partial preset and
are reported. Importing presets replaces the current library; export presets
to back it up or share it. Right-click a preset to rename or delete it.
Presets and up to 100 undo steps persist in browser storage per sketch.
Non-JSON settings values are reported explicitly instead of being silently dropped.

Code-authored presets are specified separately from settings:

```ts
sketch(
  { name: 'Example', speed: 1 },
  ({ settings }) => () => { /* draw using settings */ },
  { presets: { Fast: { speed: 2 } } },
);
```

Code-authored presets initialize a new library when no saved library exists.
Local changes and imports do not modify code presets. Restore settings is confirmed and
undoable. Restart preserves current settings and paused/running state. Changes
made programmatically are not recorded as undo steps; conflicts are confirmed
before an undo or redo overwrites them.

Use the sketch's `random()` prop for reproducible random sequences controlled
by the `seed` setting. The sequence resets on restart. This does not seed
`Math.random()` or other libraries.

Image exports use maximum quality. Legacy `export.image` settings are retained
for compatibility but no longer control exports.

The menu displays shortcuts. Space toggles playback; `Ctrl+S` saves settings,
`Ctrl+O` loads settings, and `Ctrl+P` saves a preset. `Ctrl+Shift+I` and
`Ctrl+Shift+E` import and export presets; `Ctrl+Shift+P` and `Ctrl+Shift+R`
open Plugins and Resources. Export shortcuts start with `Ctrl+E`, followed by
`P` (PNG), `J` (JPEG), `W` (WebP), `S` (SVG), or `V` (video). Release Ctrl
or keep it held for the second key. IGRA shortcuts override matching browser
shortcuts and are ignored while typing in editable controls.

CLI commands: `dev`, `run`, `raw`, `static`, `build`, `rebuild`, `embed` (see `core/src/cli/`).

The positional sketch overrides `mainSketch`. Explicit CLI flags override project
config defaults. Without `--config`, IGRA discovers `igra.config.{ts,js,json}`.
Dev/preview URLs reflect the actual listening port.

Create a project with `igra create my-project`, or create a sketch in the current
project with `igra create sketch my-sketch`. `--language ts|js` selects the output
language; interactive prompts default to JavaScript, and non-interactive runs use
JavaScript unless the flag is supplied. Sketch creation inherits the language
when the existing sketches use only TypeScript or only JavaScript.

Templates are fetched from the `templates/` folder in the IGRAjs GitHub
repository when a project or sketch is created. Use `--template <id>` to select
one explicitly. Template source files are authored in TypeScript and transpiled
to JavaScript when `--language js` is selected. Project creation asks whether to
install dependencies in an interactive terminal; use `--install` to request
installation in scripts or `--no-install` to skip it. `--root <path>` sets the
project parent for project creation and the project root for sketch creation.
The project scaffold is stored directly under `templates/project/`; the
selectable sketch templates are under `templates/sketch/`. `--template <id>`
selects a sketch template for either command.
Available sketch templates include `default`, `audio`, `body`, and `audio-body`.
Plugin sketch templates register their required resources and plugins and add
their packages to the generated project's dependencies or the existing
project's `package.json`.

## Key exports

| Export                                | What                                                                                             |
| ------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `sketch(settings, lifeFunc, options)` | Define a sketch — the main entry point                                                           |
| `defineConfig(config)`                | Type-checked `igra.config.ts` helper (from `@igrajs/core/config`)                                |
| `SketchContext`                       | The central per-sketch container (also `window.IGRA` in dev)                                     |
| `Plugin` / `Resource` base classes    | Author your own plugins (see `@igrajs/audio` for a reference implementation)                     |
| Utility modules                       | `array`, `object`, `merge`/`defaults` (`d()`), `math` (lerp/noise/easing), `art` (Color, styles) |

## Runtime globals

Injected via Vite `define`, no import needed:

- `ASSETS` — index object of your project's `assets/` tree (`ASSETS.audio['track.mp3']`)
- `CONFIG` — resolved project config
- `DEFAULTS` — global sketch defaults

## Runtime interface

Core uses Vue 3 for its minimal desktop overlay. Both bars appear briefly for one
second on startup, then hide unless hovered or keyboard-focused. Move the pointer
into the full height of either bar to reveal both bars and the main and first
subpane together with a slide animation; moving away hides the bars and unpinned
panes together. The panes also appear during the startup preview, including when
they finish initializing after the shell. Keyboard users can Tab to the reveal
buttons and activate them; Escape closes a focused bar.
The menu offers Restart, image export, and settings dialogs. Sketch-specific
controls remain in Tweakpane.
The status bar shows runtime state and canvas dimensions.

The overlay never changes canvas size or captures input while hidden. Tweakpane
keeps its existing control styling and bindings. The right edge reveals the main
pane; the left edge reveals the first subpane when configured. Both use a
20-pixel reveal zone and remain open while the pointer is over the pane, while
dragging a control, or while a control has keyboard focus. Tweakpane reserves space for
whichever bars are visible. Reduced-motion preferences are respected.

Notifications, including startup errors, appear at the bottom-left and size to
their content, expanding up to the page width with 18-pixel side margins. Show or
replace a dismissible notification with
`context.ui.showMessage(id, text, 'success' | 'info' | 'warning' | 'error')`;
remove it with `context.ui.hideMessage(id)`. Messages are plain text, not HTML.
Startup messages transfer to Vue when it mounts. If a module fails before Vue can
load, a small native fallback still displays the error and hides the loader.
`context.ui.dispose()` unmounts the shell and removes its listeners and timers.

IGRA's Vite configuration supports Vue single-file components through
`@vitejs/plugin-vue`, and Vue TSX through `@vitejs/plugin-vue-jsx`. Vue resolves
from core, including in generated projects that do not install Vue themselves.
The overlay is split into typed Vue TSX components in `src/runtime/ui/vue`:
`Shell`, `MenuBar`, `StatusBar`, and `Notifications`. The `useShellVisibility`
composable owns bar visibility, startup preview, and listener/timer cleanup.
SCSS lives in `src/runtime/ui/scss`, with separate shell, bar, and notification
partials. TypeScript preserves JSX for Vite's Vue transform; SWC builds use Vue's
JSX runtime, not React.

UI regressions (from `core`):

```powershell
node --import tsx --test tests\ui.test.ts
pnpm exec vite --config tests\ui.vite.config.ts --host 127.0.0.1 --port 4178 --strictPort
```

Open `http://127.0.0.1:4178/src/index.html`, then run in its browser console:

```js
const uiTests = await import('/tests/ui.browser.ts');
await uiTests.runTests();
```

This tests the Vue shell with real Tweakpane controls, edge visibility, canvas
input, action errors, notifications, and cleanup. The initial no-sketch message
also exercises the startup fallback and transfer to Vue.
On a fresh load of the same page, `await import('/tests/ui.runtime.ts')` runs a
minimal real sketch to smoke-test the complete runtime without project plugins.

## Automatic settings controls

The sketch pane automatically binds strings, booleans, finite numbers, nested
plain objects, and array elements. Empty/null values are omitted. Unsupported
values, accessors, and cycles produce path-specific warnings without blocking
valid controls.

Numeric defaults never invent limits. Integral count-like names (`count`,
`frames`, `seed`, etc.) use step `1`; continuous name tokens (`speed`, `scale`,
`angle`, etc.) allow fractional edits even at `0` or `1`. Unknown integral values
use step `1` (or representable spacing for very large numbers). Decimals use
step `0.01` or finer when their precision requires it:
`0.125` gets `0.001`, and `1e-20` gets `1e-20`. Inference and formatting use
15 significant digits to suppress floating-point noise; integer formatting
preserves all digits. Numeric strings remain strings.

Configure controls through sketch options:

```ts
{
  bindings: {
    speed: { min: -2, max: 2, step: 0.001 },
    offset: { x: { step: 0.1 }, y: { step: 0.01 } },
    tint: { color: { type: 'float' } },
    group: {
      step: 0.1,
      independent: { preventInherit: true },
    },
  },
  ignore: ['internal.*'],
}
```

Precedence is inferred defaults, then shared rules, then sketch metadata. Within
each set of rules, ancestor parameters inherit into descendants; deeper matches
win, and exact matches override wildcards at the same depth. `preventInherit`
stops ancestor parameters at that branch, while its own parameters can still
inherit. Directly matching shared rules remain available. Configured ranges,
including the existing shared opacity range, still produce sliders.

Exact numeric `{x,y[,z[,w]]}` and `{r,g,b[,a]}` objects use native point/color
controls. Extra fields, partial exclusions, or incompatible component metadata
keep scalar folders instead. Fractional RGB components entirely within `[0,1]`
select float colors; all-integral RGB is ambiguous and defaults to byte colors,
so specify `color.type` for float colors such as `{r:1,g:0,b:0}`. Arrays retain
indexed controls; structural editing and settings-shape HMR are not provided.

Creating or refreshing controls never writes into settings, even when configured
constraints would clamp them. Constraints apply to the control's displayed value
and subsequent edits. Color strings and object identities remain unchanged until
an edit; edited color strings may be serialized into Tweakpane's color syntax.
Composite edits emit component paths such as `offset.x`. Call `refresh()` after
changing settings programmatically, as with ordinary Tweakpane bindings.

Regression checks (from `core`):

```powershell
node --import tsx --test tests\SketchPaths.test.ts tests\SketchPane.numbers.test.ts
pnpm exec tsc --noEmit
pnpm exec vite --host 127.0.0.1 --port 4178 --strictPort
```

Open `http://127.0.0.1:4178/tests/autoBind.html` for the real-Tweakpane browser
regressions. They exercise construction, refresh, control edits, exclusions,
native controls, inheritance, arrays, and invalid input.

## Plugins

Sketches declare plugins/resources in settings; instances arrive in props:

```ts
export default sketch(
  {
    name: 'Reactive',
    resources: { audio: { source: 'microphone' } },
    plugins: { audio: AudioPlugin },
  },
  () => ({
    render: ({ audio }) => {
      /* audio.metrics.volume … */
    },
  }),
);
```

## Development (this repo)

```bash
pnpm run build   # SWC transpile to dist/ (no type checking)
pnpm run watch   # tsc -w type-watch
pnpm run clean   # remove dist/
```

Workspace TypeScript declarations stay on the 6.0 line while typescript-eslint
requires the JavaScript compiler API (TypeScript 7 is not yet supported).
ESLint uses flat-config JavaScript/TypeScript recommended presets plus Prettier.

From the monorepo root, run focused regression tests with:

```bash
node --import tsx --test core/tests/cli.test.ts core/tests/module.test.ts body/tests/BodyRecognition.test.ts
```

## Documentation

- [AGENTS.md](AGENTS.md) — full architecture deep-dive
- [IMPROVEMENTS.md](IMPROVEMENTS.md) — known bugs and improvement plan
- Monorepo map: [../AGENTS.md](../AGENTS.md)
