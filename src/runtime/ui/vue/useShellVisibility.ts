import { onMounted, onUnmounted, ref } from 'vue';

const MENU_HEIGHT = 52;
const STATUS_HEIGHT = 34;

export function useShellVisibility() {
  const root = ref<HTMLElement>();
  const barsVisible = ref(false);
  let hideTimer: ReturnType<typeof setTimeout>;
  let introTimer: ReturnType<typeof setTimeout>;
  let showingIntro = true;
  let introDismissed = false;
  let pointerY: number | undefined;

  function hasKeyboardFocus() {
    return !!root.value?.querySelector(
      '.igra-menubar details[open], .igra-menubar :focus-visible, .igra-statusbar :focus-visible',
    );
  }

  function reveal(visible: boolean) {
    barsVisible.value = visible;
    document.documentElement.classList.toggle('igra-bars-visible', visible);
    document.documentElement.style.setProperty(
      '--igra-menu-inset',
      visible ? `${MENU_HEIGHT}px` : '0px',
    );
    document.documentElement.style.setProperty(
      '--igra-status-inset',
      visible ? `${STATUS_HEIGHT}px` : '0px',
    );
  }

  function updateVisibility() {
    clearTimeout(hideTimer);
    const top = pointerY !== undefined && pointerY <= MENU_HEIGHT;
    const bottom = pointerY !== undefined && pointerY >= window.innerHeight - STATUS_HEIGHT;
    if (showingIntro || top || bottom || hasKeyboardFocus()) reveal(true);
    else hideTimer = setTimeout(() => reveal(false), 180);
  }

  function updatePointer(event: PointerEvent) {
    pointerY = event.clientY;
    updateVisibility();
  }

  function hideUnfocused() {
    clearTimeout(hideTimer);
    pointerY = undefined;
    reveal(showingIntro || hasKeyboardFocus());
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape') return;
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      root.value?.contains(target) &&
      target.closest('.igra-menubar, .igra-statusbar, .igra-shell-reveal')
    ) {
      event.preventDefault();
      root.value
        ?.querySelectorAll<HTMLDetailsElement>('.igra-menubar details[open]')
        .forEach((menu) => {
          menu.open = false;
        });
      target.blur();
      showingIntro = false;
      introDismissed = true;
      clearTimeout(introTimer);
      reveal(false);
    }
  }

  function preview() {
    if (introDismissed) return;
    clearTimeout(introTimer);
    showingIntro = true;
    reveal(true);
    introTimer = setTimeout(() => {
      showingIntro = false;
      updateVisibility();
    }, 1000);
  }

  onMounted(() => {
    preview();
    document.addEventListener('pointermove', updatePointer, { passive: true });
    document.addEventListener('pointerdown', updatePointer, { passive: true });
    document.addEventListener('pointerleave', hideUnfocused);
    document.addEventListener('focusin', updateVisibility);
    document.addEventListener('keydown', onKeydown);
    window.addEventListener('blur', hideUnfocused);
  });

  onUnmounted(() => {
    clearTimeout(hideTimer);
    clearTimeout(introTimer);
    document.removeEventListener('pointermove', updatePointer);
    document.removeEventListener('pointerdown', updatePointer);
    document.removeEventListener('pointerleave', hideUnfocused);
    document.removeEventListener('focusin', updateVisibility);
    document.removeEventListener('keydown', onKeydown);
    window.removeEventListener('blur', hideUnfocused);
    document.documentElement.classList.remove('igra-bars-visible');
    document.documentElement.style.removeProperty('--igra-menu-inset');
    document.documentElement.style.removeProperty('--igra-status-inset');
  });

  return { root, barsVisible, reveal, preview };
}
