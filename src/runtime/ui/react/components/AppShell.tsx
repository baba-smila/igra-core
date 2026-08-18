// import { useState } from 'react';
// import { CommandProvider } from './CommandProvider.js';
// import { DialogManager } from './DialogManager.js';
// import { GlobalShortcuts } from './GlobalShortcuts.js';
// import { LeftPaneHost } from './LeftPaneHost.js';
// import { MenuBar } from './MenuBar.js';
// import { RightPaneHost } from './RightPaneHost.js';
// import { StatusBar } from './StatusBar.js';
// import type { DialogId } from './shellTypes.js';
// import { ToastManager, useToast } from './ToastManager.js';

// function AppShellContent() {
//   const [activeDialog, setActiveDialog] = useState<DialogId | null>(null);
//   const { notify } = useToast();

//   return (
//     <CommandProvider openDialog={setActiveDialog} notify={notify}>
//       <div className="igra-shell-overlay bp5-dark" aria-label="IGRA Shell Overlay">
//         <MenuBar />
//         <LeftPaneHost />
//         <RightPaneHost />
//         <StatusBar />
//         <DialogManager activeDialog={activeDialog} onClose={() => setActiveDialog(null)} />
//         <GlobalShortcuts />
//       </div>
//     </CommandProvider>
//   );
// }

// export function AppShell() {
//   return (
//     <ToastManager>
//       <AppShellContent />
//     </ToastManager>
//   );
// }
