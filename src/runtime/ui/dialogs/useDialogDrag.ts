import { onUnmounted, ref } from 'vue';
import type { Ref } from 'vue';

export function useDialogDrag(offset: Ref<{ x: number; y: number }> = ref({ x: 0, y: 0 })) {
  let cleanup: (() => void) | undefined;

  function start(event: PointerEvent) {
    if (event.button !== 0 || (event.target instanceof Element && event.target.closest('button, input, select, textarea'))) return;
    event.preventDefault();
    cleanup?.();
    const startX = event.clientX;
    const startY = event.clientY;
    const initial = { ...offset.value };
    const move = (next: PointerEvent) => {
      if (next.pointerId !== event.pointerId) return;
      offset.value = { x: initial.x + next.clientX - startX, y: initial.y + next.clientY - startY };
    };
    const end = (next: PointerEvent) => {
      if (next.pointerId === event.pointerId) cleanup?.();
    };
    cleanup = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      cleanup = undefined;
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }
  onUnmounted(() => cleanup?.());
  return { offset, start };
}
