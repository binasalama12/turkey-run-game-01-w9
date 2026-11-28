// Keyboard and mouse input: arrows / WASD / space to jump, down to duck, the side keys
// lean the turkey forward or back, P or Esc pauses, Enter or a click confirms.
export const ACTION_JUMP = 'jump';
export const ACTION_DUCK = 'duck';
export const ACTION_FORWARD = 'forward';
export const ACTION_BACK = 'back';
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';

const KEYMAP = {
  ArrowUp: ACTION_JUMP, KeyW: ACTION_JUMP, Space: ACTION_JUMP,
  ArrowDown: ACTION_DUCK, KeyS: ACTION_DUCK,
  ArrowRight: ACTION_FORWARD, KeyD: ACTION_FORWARD,
  ArrowLeft: ACTION_BACK, KeyA: ACTION_BACK,
  Enter: ACTION_CONFIRM, KeyR: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE, Escape: ACTION_PAUSE,
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (!action) return;
    event.preventDefault();
    if (!event.repeat) pressed.add(action);
    held.add(action);
  });
  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action) held.delete(action);
  });
  canvas.addEventListener('pointerdown', (event) => {
    pressed.add(ACTION_CONFIRM);
    // A tap on the upper half jumps; on the lower half it ducks.
    pressed.add(event.clientY > window.innerHeight / 2 ? ACTION_DUCK : ACTION_JUMP);
    held.add(event.clientY > window.innerHeight / 2 ? ACTION_DUCK : ACTION_JUMP);
  });
  window.addEventListener('pointerup', () => { held.delete(ACTION_JUMP); held.delete(ACTION_DUCK); });
  return {
    held: (action) => held.has(action),
    pressed: (action) => pressed.has(action),
    endFrame() { pressed.clear(); },
  };
}
