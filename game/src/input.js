// Keyboard and pointer input for Sunset Strikers.
// WASD / arrows move, Space shoots, Shift sprints, P pauses, M mutes, R restarts.
// Clicking (or touch-dragging) the pitch sets a move target for the controlled player.
// One-shot presses are queued as bit flags and taken once by the loop.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const SHOOT = new Set(['Space', 'KeyJ', 'KeyX']);
const SPRINT = new Set(['ShiftLeft', 'ShiftRight']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const RESTART = new Set(['KeyR']);
const MUTE = new Set(['KeyM']);

export function createInput(target, toLogical) {
  const keys = new Set();
  let actions = 0;
  let mouseX = 0, mouseY = 0, mouseActive = false;
  let mouseDown = false;

  function updateMouse(event) {
    const rect = target.getBoundingClientRect();
    const p = toLogical(event.clientX - rect.left, event.clientY - rect.top);
    mouseX = p.x; mouseY = p.y;
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code) || RIGHT.has(event.code) || UP.has(event.code) ||
        DOWN.has(event.code) || SHOOT.has(event.code) || SPRINT.has(event.code)) {
      keys.add(event.code);
      // Space also starts / restarts the match from the title and full-time screens.
      if (SHOOT.has(event.code) && !event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => { keys.clear(); mouseDown = false; mouseActive = false; });

  target.addEventListener('pointerdown', (event) => {
    mouseDown = true; mouseActive = true; updateMouse(event);
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointermove', (event) => { if (mouseDown) updateMouse(event); });
  window.addEventListener('pointerup', () => { mouseDown = false; mouseActive = false; });

  function has(set) { for (const k of set) if (keys.has(k)) return true; return false; }

  return {
    /** Normalised move vector from keys (-1..1 each axis). */
    get moveX() { return (has(RIGHT) ? 1 : 0) - (has(LEFT) ? 1 : 0); },
    get moveY() { return (has(DOWN) ? 1 : 0) - (has(UP) ? 1 : 0); },
    get sprint() { return has(SPRINT); },
    get shoot() { return has(SHOOT); },
    get mouseActive() { return mouseActive; },
    get mouseX() { return mouseX; },
    get mouseY() { return mouseY; },
    takeActions() { const taken = actions; actions = 0; return taken; },
  };
}
