# Standalone sketch dialogs

Import `createSketchDialogs` from `@igrajs/core/runtime/ui/dialogs/index.js` and provide a
`SketchDialogSource` with `getSettings`, `getPaths`, and an async `applySettings` callback.
Connect menu actions to `dialogs.open('settings')`,
`dialogs.open('plugins')`, or `dialogs.open('resources')` (or use `toggle`).
`close(kind)`, `isOpen(kind)`, and `dispose()` manage the dialog lifecycle;
dispose the controller when its owner unmounts. No runtime or shell integration
is installed automatically.

Controls use the source's binding metadata and edit an independent draft; they
do not depend on Tweakpane. Settings excludes the plugin and resource roots;
the other dialogs show those respective roots. Each dialog stages its edits;
Apply commits them, OK commits and closes, and Cancel or Escape discards them.
Sliders update the draft while dragging. In fullscreen, page dimensions are
hidden while units, resolution, bleed, and scaling remain editable.
Color swatches open a themed picker with keyboard-accessible hue and
saturation/brightness controls; the adjacent text field still accepts color
strings. Color edits remain staged like other dialog changes.
When used by the runtime, commits go through its settings history and restart
handling as one operation. Standalone callers decide how to commit through
`applySettings`. Conflicting external changes are rejected rather than overwritten.
Call `rebuild()` when settings or binding metadata change externally.

Dialogs are non-modal: the canvas remains interactive, Escape closes the
focused dialog, and closing restores focus when appropriate. Empty sections
display an explanatory message.

The browser regression fixture is `tests/dialogs.browser.html`: serve the core
directory with `pnpm exec vite --config tests/ui.vite.config.ts` and run
`await window.runDialogTests()` in the browser console.
