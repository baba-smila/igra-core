// import { Button, Menu, MenuDivider, MenuItem, Navbar, NavbarGroup, Popover, Position } from '@blueprintjs/core';
// import type { ReactNode } from 'react';
// import { useCommands } from './CommandProvider.js';

// interface MenuButtonProps {
//   label: string;
//   children: ReactNode;
// }

// function MenuButton({ label, children }: MenuButtonProps) {
//   return (
//     <Popover interactionKind="click" placement={Position.BOTTOM_LEFT} content={<Menu>{children}</Menu>} minimal>
//       <Button className="igra-shell-menu-button" minimal small text={label} />
//     </Popover>
//   );
// }

// export function MenuBar() {
//   const { execute } = useCommands();

//   return (
//     <Navbar className="igra-shell-menubar bp5-dark">
//       <NavbarGroup>
//         <MenuButton label="File">
//           <MenuItem text="New Configuration" onClick={() => execute('newConfiguration')} />
//           <MenuItem text="Open Configuration..." onClick={() => execute('openConfiguration')} />
//           <MenuItem text="Open Recent" onClick={() => execute('openRecent')} />
//           <MenuDivider />
//           <MenuItem text="Save Configuration" onClick={() => execute('saveConfiguration')} />
//           <MenuItem text="Save Configuration As..." onClick={() => execute('saveConfigurationAs')} />
//           <MenuDivider />
//           <MenuItem text="Export PNG" onClick={() => execute('exportPng')} />
//           <MenuItem text="Export SVG" onClick={() => execute('exportSvg')} />
//           <MenuDivider />
//           <MenuItem text="Close" onClick={() => execute('closeConfiguration')} />
//         </MenuButton>

//         <MenuButton label="Presets">
//           <MenuItem text="Save Preset" onClick={() => execute('savePreset')} />
//           <MenuItem text="Save Preset As..." onClick={() => execute('savePresetAs')} />
//           <MenuDivider />
//           <MenuItem text="Load Preset" onClick={() => execute('loadPreset')} />
//           <MenuDivider />
//           <MenuItem text="Rename Preset" onClick={() => execute('renamePreset')} />
//           <MenuItem text="Duplicate Preset" onClick={() => execute('duplicatePreset')} />
//           <MenuItem text="Delete Preset" onClick={() => execute('deletePreset')} />
//         </MenuButton>

//         <MenuButton label="Help">
//           <MenuItem text="Keyboard Shortcuts" onClick={() => execute('keyboardShortcuts')} />
//           <MenuItem text="Documentation" onClick={() => execute('documentation')} />
//           <MenuItem text="About" onClick={() => execute('about')} />
//         </MenuButton>
//       </NavbarGroup>
//     </Navbar>
//   );
// }
