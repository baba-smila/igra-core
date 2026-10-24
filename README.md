# @igrajs/core

The core of **IGRAjs**, a creative-coding framework for interactive visuals and generative art. Contains the sketch runtime, the `igra` CLI, a Vite-powered dev server with HMR, and the plugin/resource system that feature packages (like `@igrajs/audio` and `@igrajs/body`) build on.

## Install

```bash
pnpm add @igrajs/core
```

## Quick start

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
