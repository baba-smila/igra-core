import $ from 'jquery';

export const isMouseDown = {
  left: false,
  right: false,
  center: false,
};
$(() => {
  document.body.onmousedown = function (e) {
    if (e.button === 0) isMouseDown.left = true;
    if (e.button === 1) isMouseDown.center = true;
    if (e.button === 2) isMouseDown.right = true;
  };
  document.body.onmouseup = function (e) {
    if (e.button === 0) isMouseDown.left = false;
    if (e.button === 1) isMouseDown.center = false;
    if (e.button === 2) isMouseDown.right = false;
  };
});
