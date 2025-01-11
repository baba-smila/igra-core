import VanillaContextMenu from 'vanilla-context-menu';
import { IgraContext } from './types';

export function createContextMenu({
  pMapping: mapping,
}: IgraContext): VanillaContextMenu {
  return new VanillaContextMenu({
    scope: document.querySelector('main'),
    transitionDuration: 0,
    menuItems: [
      {
        label: 'Add bezier map',
        // iconClass: 'fa fa-scissors',
        callback: (e) => {
          mapping.createBezierMap(e.clientX, e.clientY);
        },
      },
      // {
      //   label: 'Add triangle map',
      //   // iconClass: 'fa fa-scissors',
      //   callback: (e) => {
      //     mapping.createTriMap(e.clientX, e.clientY);
      //   },
      // },
      // {
      //   label: 'Add poly map',
      //   // iconClass: 'fa fa-scissors',
      //   callback: (e) => {
      //     mapping.createPolyMap(e.clientX, e.clientY);
      //   },
      // },
      // {
      //   label: 'Add quad map',
      //   // iconClass: 'fa fa-scissors',
      //   callback: (e) => {
      //     mapping.createQuadMap(e.clientX, e.clientY);
      //   },
      // },
    ],
  });
}
