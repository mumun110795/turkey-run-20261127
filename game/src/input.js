// Keyboard and mouse input. Held keys are read every frame as a plain state object (the
// same shape the screenshot scenes feed the simulation), and one-shot presses (jump,
// confirm, pause) are latched until the game consumes them, so a tap between frames is
// never lost.

export const ACTIONS = ['left', 'right', 'up', 'down', 'confirm', 'pause'];

const KEYMAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  Space: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Enter: 'confirm',
  KeyP: 'pause',
  Escape: 'pause',
};

export function createInput(canvas) {
  const held = { left: false, right: false, up: false, down: false, confirm: false, pause: false };
  const latched = { up: false, confirm: false, pause: false };
  const clicks = [];

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (!action) return;
    event.preventDefault();
    if (!event.repeat) {
      held[action] = true;
      if (latched[action] !== undefined) latched[action] = true;
    }
  });
  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (!action) return;
    event.preventDefault();
    held[action] = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    clicks.push(toLogical(event));
    latched.confirm = true;
  });

  return {
    /** The held-key state, in the shape the simulation steps with. */
    held,
    /** True once per distinct press of 'up' | 'confirm' | 'pause' until consumed. */
    takePress(action) {
      const was = latched[action] === true;
      latched[action] = false;
      return was;
    },
    /** Queued canvas clicks in logical coordinates, oldest first. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
  };
}
