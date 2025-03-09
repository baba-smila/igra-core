import { SketchSettings, SketchSettingsChange } from '@core/types/index.js';
import { SketchRuntime } from './SketchRuntime.js';
import $ from 'jquery';

export class UI<TSettings extends SketchSettings> {
  constructor(public runtime: SketchRuntime<TSettings>) {}

  // contextMenu: VanillaContextMenu;

  //#region Message bars
  init(change: SketchSettingsChange<TSettings>) {
    const { projection } = this.runtime;

    // Projection mapping message bars
    if (projection.options.enable && !projection.anySurfaces)
      this.showMessageBar(
        'no-surfaces',
        'No mapping surfaces - add surface or cancel mapping',
        'warning',
      );
    else this.hideMessageBar('no-surfaces');

    // Context menu
    // if (runtime.contextMenu) runtime.contextMenu.off(); // Remove old one
    // if (runtime.projection.options.enable)
    //   runtime.contextMenu = createContextMenu(context); // Create new one
    //#endregion
  }

  showMessageBar(
    id: string,
    message: string,
    type: 'success' | 'info' | 'warning' | 'error',
  ) {
    const exisiting = document.getElementById(id);
    if (exisiting) {
      exisiting.style.display = 'block';
      return;
    }

    const messageBar = document
      .getElementById('message-bar')
      .cloneNode(true) as HTMLElement;
    const container = messageBar.querySelector('.container');

    container.innerHTML = message;

    messageBar.className += ' ' + type;
    messageBar.id = id;
    messageBar.style.display = 'block';

    document.body.appendChild(messageBar);
  }

  hideMessageBar(id: string) {
    const messageBar = document.getElementById(id);

    messageBar?.remove();
  }
  //#endregion

  //#region Context menu
  createContextMenu() {
    // return new Menu({
    //   scope: document.querySelector('main'),
    //   transitionDuration: 0,
    //   menuItems: [
    //     {
    //       label: 'Add bezier map',
    //       // iconClass: 'fa fa-scissors',
    //       callback: (e) => {
    //         mapping.createBezierMap(e.clientX, e.clientY);
    //       },
    //     },
    //     // {
    //     //   label: 'Add triangle map',
    //     //   // iconClass: 'fa fa-scissors',
    //     //   callback: (e) => {
    //     //     mapping.createTriMap(e.clientX, e.clientY);
    //     //   },
    //     // },
    //     // {
    //     //   label: 'Add poly map',
    //     //   // iconClass: 'fa fa-scissors',
    //     //   callback: (e) => {
    //     //     mapping.createPolyMap(e.clientX, e.clientY);
    //     //   },
    //     // },
    //     // {
    //     //   label: 'Add quad map',
    //     //   // iconClass: 'fa fa-scissors',
    //     //   callback: (e) => {
    //     //     mapping.createQuadMap(e.clientX, e.clientY);
    //     //   },
    //     // },
    //   ],
    // });
  }
  //#endregion

  loader(action: 'hide' | 'show') {
    $('.loader')[action]();
  }
}
