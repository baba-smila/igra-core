export function showMessageBar(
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

export function hideMessageBar(id: string) {
  const messageBar = document.getElementById(id);

  messageBar?.remove();
}
