import $ from 'jquery';
import { SketchContext } from '../class/SketchContext.js';
// import { mountReact } from './react/main.js';

export class UI {
  constructor(public context: SketchContext) {}

  //#region React
  mount(containerId = 'react') {
    const container = document.getElementById(containerId);
    // if (container) mountReact(container);
  }
  //#endregion

  //#region Message bars

  showMessage(id: string, message: string, type: 'success' | 'info' | 'warning' | 'error') {
    const exisiting = document.getElementById(id);
    if (exisiting) {
      exisiting.style.display = 'block';
      return;
    }

    const messageBar = document.getElementById('message-bar').cloneNode(true) as HTMLElement;
    const container = messageBar.querySelector('.container');

    container.innerHTML = message;

    messageBar.className += ' ' + type;
    messageBar.id = id;
    messageBar.style.display = 'block';

    document.body.appendChild(messageBar);
  }

  hideMessage(id: string) {
    const messageBar = document.getElementById(id);

    messageBar?.remove();
  }
  //#endregion

  loader(action: 'hide' | 'show') {
    $('.loader')[action]();
  }
}
