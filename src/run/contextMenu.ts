import VanillaContextMenu from 'vanilla-context-menu';
import { IgraContext } from '../types/IgraContext.js';
import { IgraRuntime } from '../types/IgraRuntime.js';

export function createContextMenu({ pMapping: mapping }: IgraRuntime) {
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
