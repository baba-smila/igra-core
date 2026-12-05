window['DEFAULTS'] = {};
window['CONFIG'] = {};
window['ASSETS'] = {};

const { sketch } = await import('../src/runtime/sketch.js');
const life = sketch(
  { name: 'Vue runtime smoke', background: '#0c111a', animate: false, speed: 0.5 },
  () =>
    ({ context, width, height }) => {
      context.d2.strokeStyle = '#94a6da';
      context.d2.lineWidth = 2;
      context.d2.beginPath();
      context.d2.arc(width / 2, height / 2, 100, 0, Math.PI * 2);
      context.d2.stroke();
    },
  { boot: false },
);

window.igraMessages?.hide('igra-no-sketch');
await life.execute();
export const runtime = life.context.runtime;
