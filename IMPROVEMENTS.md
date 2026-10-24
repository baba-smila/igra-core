# @igrajs/core — Improvement List

Findings from a full architecture pass (2026-10-24). All items verified against source. Tags: severity 🔴 high / 🟡 medium / 🟢 low · effort **S** <1h, **M** hours, **L** days.

## 🐛 Bugs

| # | Item | Location | Sev | Effort |
| --- | --- | --- | --- | --- |
| 1 | **Swallowed asset-build error** — `// todo handle error here`; asset copy failures are silently ignored | [src/execute/multipleAssets/build.ts:248](src/execute/multipleAssets/build.ts#L248) | 🔴 | S |
| 2 | **No error containment in plugin/resource init** — `SketchRuntime.init()` awaits plugin/resource `init()` chains without try/catch; one failing plugin can kill sketch boot with an unhandled rejection | [src/runtime/class/SketchRuntime.ts](src/runtime/class/SketchRuntime.ts) | 🔴 | M |
| 3 | **Dead file** — entire memoization module commented out; delete or revive | [src/mem.ts](src/mem.ts) | 🟢 | S |
| 4 | **BOOT busy-polling** — `index.html` polls `window.BOOT` every 10 ms until defined; use an event/callback instead | [src/index.html](src/index.html) | 🟢 | S |
| 5 | **Redundant validation** — `validate()` throws when `project.assets` is missing, then `assetDirsPlugin()` re-checks the same condition; consolidate | [src/execute/ExecutionContext.ts](src/execute/ExecutionContext.ts) | 🟢 | S |

## 🏛️ Architecture

| # | Item | Sev | Effort |
| --- | --- | --- | --- |
| 1 | **`ExecutionContext` god-object** — ~1000 lines, 13+ responsibilities (config, paths, flags, discovery, validation, assets, Vite plugins, HMR, env vars, watchers, servers). Self-admitted: `// TODO: Overview and improve ExecutionContext` ([src/execute/ExecutionContext.ts:130](src/execute/ExecutionContext.ts#L130)). Split into `ConfigLoader`, `PathResolver`, `SketchDiscovery`, `ViteConfigurer`, `AssetPipeline` behind one facade. | 🔴 | L |
| 2 | **Globals are untyped** — `ASSETS: any` ([src/global.ts](src/global.ts)). Asset-key typos fail only at runtime. Generate an `assets.d.ts` schema when `dirIndexObject()` builds the tree. | 🟡 | M |
| 3 | **Prototype pollution without isolation** — [src/extensions/](src/extensions/) patches `Number`, `String`, `Canvas`, `MediaStream`… with no guards or namespace. Conflicts with any third-party lib doing the same are undebuggable. At minimum document each patch; ideally gate behind explicit opt-in. | 🟡 | M |
| 4 | **Order-sensitive side-effect imports** — [object.ts](src/object.ts) and [regex.ts](src/regex.ts) import `extensions/index.js` for side effects; `ExtensionFactory` ↔ `SketchContext` cross-imports risk cycles. Make extension loading an explicit single entry call. | 🟡 | M |
| 5 | **Hard Vite lock-in** — `ExecutionContext` constructs Vite plugins/MPA/define directly; no bundler abstraction. Acceptable if Vite-only is a stated decision — write it down. | 🟡 | L |
| 6 | **Static `resourceType`** — plugins must declare resource types at class-definition time; no runtime registration. Limits plugin composition. | 🟢 | M |
| 7 | **Unfinished React UI** — [src/runtime/ui/](src/runtime/ui/) exists but is not mounted; either wire it or remove to cut dead weight (React/Blueprint/FlexLayout are heavy deps). | 🟢 | S |

## 🔧 DX & Tooling

| # | Item | Sev | Effort |
| --- | --- | --- | --- |
| 1 | **Builds never type-check** — `build` = SWC transpile only. Add `tsc --noEmit` to `build` (or a CI gate) so broken types can't ship silently. | 🔴 | S |
| 2 | **`//@ts-nocheck` in const.ts** ([src/const.ts:1](src/const.ts#L1)) — remove by typing the `package.json` import. | 🟢 | S |
| 3 | **`@ts-ignore` on SCSS import** ([src/runtime/index.ts:4](src/runtime/index.ts#L4)) — declare `*.scss` modules in `style.d.ts` instead. | 🟢 | S |
| 4 | **TODO inventory** — implement, ticket, or delete: layering system & usage example ([src/runtime/sketch.ts:14](src/runtime/sketch.ts#L14), [:42](src/runtime/sketch.ts#L42)); cross-settings types, `set/update/on/onKey`, hotkeys ([src/runtime/class/SketchLife.ts:88-95](src/runtime/class/SketchLife.ts#L88-L95)); settings HMR ([src/runtime/class/SketchRuntime.ts:288](src/runtime/class/SketchRuntime.ts#L288)); shadows ([src/art/style/apply.ts:7](src/art/style/apply.ts#L7)); equations stub ([src/math/equations/equations.ts:4](src/math/equations/equations.ts#L4)); flip render ([src/types/sketch/SketchSettings.ts:35](src/types/sketch/SketchSettings.ts#L35)) | 🟡 | varies |
| 5 | **Zero tests** in the package — no safety net for the merge/discovery/HMR logic. | 🟡 | L |
| 6 | **NestJS + Socket.IO as core deps** for a server feature that isn't obviously used — audit and possibly slim the dependency tree (52 deps). | 🟢 | M |

## Priority shortlist

1. Type-check gate on builds (DX-1) — cheapest, prevents the most silent damage.
2. Error containment in `SketchRuntime.init()` (Bug-2) + asset-build error handling (Bug-1).
3. `ExecutionContext` split (Arch-1) — unlocks everything else server-side.
