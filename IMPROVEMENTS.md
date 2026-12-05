# @igrajs/core — Improvement List

Findings from a full architecture pass (2026-10-24). All items verified against source. Tags: severity 🔴 high / 🟡 medium / 🟢 low · effort **S** <1h, **M** hours, **L** days.

## 🐛 Bugs

| # | Item | Location | Sev | Effort |
| --- | --- | --- | --- | --- |
| 1 | **Dead file** — entire memoization module commented out; delete or revive | [src/mem.ts](src/mem.ts) | 🟢 | S |

## 🏛️ Architecture

| # | Item | Sev | Effort |
| --- | --- | --- | --- |
| 1 | **`ExecutionContext` god-object** — ~1000 lines, 13+ responsibilities (config, paths, flags, discovery, validation, env vars, watchers, servers). Vite plugin/page/alias/HMR setup has been extracted to [src/execute/vite.ts](src/execute/vite.ts); split remaining responsibilities behind the facade incrementally. | 🔴 | L |
| 2 | **Globals are untyped** — `ASSETS: any` ([src/global.ts](src/global.ts)). Asset-key typos fail only at runtime. Generate an `assets.d.ts` schema when `dirIndexObject()` builds the tree. | 🟡 | M |
| 3 | **Prototype pollution without isolation** — [src/extensions/](src/extensions/) patches `Number`, `String`, `Canvas`, `MediaStream`… with no guards or namespace. Conflicts with any third-party lib doing the same are undebuggable. At minimum document each patch; ideally gate behind explicit opt-in. | 🟡 | M |
| 4 | **Order-sensitive side-effect imports** — [object.ts](src/object.ts) and [regex.ts](src/regex.ts) import `extensions/index.js` for side effects; `ExtensionFactory` ↔ `SketchContext` cross-imports risk cycles. Make extension loading an explicit single entry call. | 🟡 | M |
| 5 | **Hard Vite lock-in** — `ExecutionContext` constructs Vite plugins/MPA/define directly; no bundler abstraction. Acceptable if Vite-only is a stated decision — write it down. | 🟡 | L |
| 6 | **Static `resourceType`** — plugins must declare resource types at class-definition time; no runtime registration. Limits plugin composition. | 🟢 | M |

## Fixed

- Asset copy and symlink read failures now propagate from production builds; dev asset requests return a logged 404 if a symlink cannot be resolved.
- Sketch boot failures hide the loader and show a text-safe Vue notification, with a native fallback for failures before Vue loads.
- Sketch startup uses a one-shot registration callback instead of polling; module initialization failures are shown, and pages without an auto-boot sketch hide the loader and display an informational message.
- Vite plugin, MPA page/route, Vue resolution, server-header, and sketch-argument HMR setup now live in `src/execute/vite.ts`.
- The unused legacy UI and its dependencies were replaced by a Vue shell: edge-revealed menu/status bars, live runtime metadata, real runtime actions, and dismissible notifications. Existing Tweakpane controls reserve space for revealed bars; hidden chrome does not intercept canvas input.
- Unchanged builds are skipped only when a scoped source/configuration metadata fingerprint matches and the output index exists. The fingerprint cache is stored outside the project under the OS temporary directory.
- Development asset middleware reads files asynchronously; read failures are logged and return 404.

## 🔧 DX & Tooling

| # | Item | Sev | Effort |
| --- | --- | --- | --- |
| 1 | **Builds never type-check** — `build` = SWC transpile only. Add `tsc --noEmit` to `build` (or a CI gate) so broken types can't ship silently. | 🔴 | S |
| 2 | **`//@ts-nocheck` in const.ts** ([src/const.ts:1](src/const.ts#L1)) — remove by typing the `package.json` import. | 🟢 | S |
| 3 | **`@ts-ignore` on SCSS import** ([src/runtime/index.ts:4](src/runtime/index.ts#L4)) — declare `*.scss` modules in `style.d.ts` instead. | 🟢 | S |
| 4 | **TODO inventory** — implement, ticket, or delete: layering system & usage example ([src/runtime/sketch.ts:14](src/runtime/sketch.ts#L14), [:42](src/runtime/sketch.ts#L42)); cross-settings types, `set/update/on/onKey`, hotkeys ([src/runtime/class/SketchLife.ts:88-95](src/runtime/class/SketchLife.ts#L88-L95)); settings HMR ([src/runtime/class/SketchRuntime.ts:288](src/runtime/class/SketchRuntime.ts#L288)); shadows ([src/art/style/apply.ts:7](src/art/style/apply.ts#L7)); equations stub ([src/math/equations/equations.ts:4](src/math/equations/equations.ts#L4)); flip render ([src/types/sketch/SketchSettings.ts:35](src/types/sketch/SketchSettings.ts#L35)) | 🟡 | varies |
| 5 | **Tests are not wired to a package script** — focused Node tests exist under `tests/`, but there is no package-level test command. | 🟡 | S |
| 6 | **NestJS + Socket.IO as core deps** for a server feature that isn't obviously used — audit and possibly slim the dependency tree (52 deps). | 🟢 | M |

## Priority shortlist

1. Type-check gate on builds (DX-1) — cheapest, prevents the most silent damage.
2. `ExecutionContext` split (Arch-1) — Vite setup is extracted; split remaining responsibilities incrementally.
