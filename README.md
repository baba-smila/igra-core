# @igrajs/core

The core of **IGRAjs**, a creative-coding framework for interactive visuals and generative art. Contains the sketch runtime, the `igra` CLI, a Vite-powered dev server with HMR, and the plugin/resource system that feature packages (like `@igrajs/audio` and `@igrajs/body`) build on.

## Install

```bash
pnpm add @igrajs/core
```

## Quick start

Create a project without globally installing the CLI:

```bash
npm create igra@latest my-project -- --language ts --template audio --install
```

Use `npm create igra` for interactive creation, or `--language js` for JavaScript.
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
```

CLI commands: `dev`, `run`, `raw`, `static`, `build`, `rebuild`, `embed` (see `core/src/cli/`).

## Key exports

| Export | What |
| --- | --- |
| `sketch(settings, lifeFunc, options)` | Define a sketch — the main entry point |
| `defineConfig(config)` | Type-checked `igra.config.ts` helper (from `@igrajs/core/config`) |
| `SketchContext` | The central per-sketch container (also `window.IGRA` in dev) |
| `Plugin` / `Resource` base classes | Author your own plugins (see `@igrajs/audio` for a reference implementation) |
| Utility modules | `array`, `object`, `merge`/`defaults` (`d()`), `math` (lerp/noise/easing), `art` (Color, styles) |

## Runtime globals

Injected via Vite `define`, no import needed:

- `ASSETS` — index object of your project's `assets/` tree (`ASSETS.audio['track.mp3']`)
- `CONFIG` — resolved project config
- `DEFAULTS` — global sketch defaults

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
  () => ({ render: ({ audio }) => { /* audio.metrics.volume … */ } }),
);
```

## Development (this repo)

```bash
pnpm run build   # SWC transpile to dist/ (no type checking)
pnpm run watch   # tsc -w type-watch
pnpm run clean   # remove dist/
```

## Documentation

- [AGENTS.md](AGENTS.md) — full architecture deep-dive
- [IMPROVEMENTS.md](IMPROVEMENTS.md) — known bugs and improvement plan
- Monorepo map: [../AGENTS.md](../AGENTS.md)
