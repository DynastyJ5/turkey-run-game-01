// Keyboard and mouse, reduced to the game's own actions: jump (an edge), slide (held),
// confirm (start / restart), pause and mute. The page never scrolls on Space or arrows.
export const ACTION_NONE = 0;
export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const CONFIRM_KEYS = new Set(['Enter', 'Space']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(canvas) {
  const held = new Set();
  let queued = ACTION_NONE;
  let slideHeld = false;

  function onKeyDown(event) {
    if (
      JUMP_KEYS.has(event.code) ||
      SLIDE_KEYS.has(event.code) ||
      CONFIRM_KEYS.has(event.code)
    ) {
      event.preventDefault();
    }
    if (event.repeat) return;
    held.add(event.code);
    if (JUMP_KEYS.has(event.code)) queued |= ACTION_JUMP | ACTION_CONFIRM;
    if (SLIDE_KEYS.has(event.code)) slideHeld = true;
    if (CONFIRM_KEYS.has(event.code)) queued |= ACTION_CONFIRM;
    if (PAUSE_KEYS.has(event.code)) queued |= ACTION_PAUSE;
    if (MUTE_KEYS.has(event.code)) queued |= ACTION_MUTE;
  }

  function onKeyUp(event) {
    held.delete(event.code);
    if (SLIDE_KEYS.has(event.code)) slideHeld = held.has('ArrowDown') || held.has('KeyS');
  }

  function onPointerDown(event) {
    event.preventDefault();
    queued |= ACTION_JUMP | ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** The actions queued since the last read, plus whether slide is held right now. */
    takeActions() {
      const actions = queued | (slideHeld ? ACTION_SLIDE : 0);
      queued = ACTION_NONE;
      return actions;
    },
    /** The held slide state for the screenshot stager, which reads no real input. */
    slideHeld() {
      return slideHeld;
    },
  };
}
