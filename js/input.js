// Input handling for Jumper Dash.
// - held: Set of key codes currently down (from keydown/keyup on window)
// - pressed: one-shot "pressed this step" set, cleared each fixed step
// Prevents scrolling on game keys.
(() => {
  'use strict';
  const GAME_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter', 'KeyP', 'KeyR', 'KeyW', 'KeyA', 'KeyD', 'KeyS'];

  const held = new Set();
  const pressed = new Set();

  const normalize = (code) => {
    // Map WASD to arrow equivalents for held checks, and Space/Enter stay as-is.
    const map = {
      KeyW: 'ArrowUp', KeyA: 'ArrowLeft', KeyS: 'ArrowDown', KeyD: 'ArrowRight',
    };
    return map[code] || code;
  };

  const onKeydown = (e) => {
    if (!GAME_KEYS.includes(e.code)) return;
    e.preventDefault();
    const k = normalize(e.code);
    if (!e.repeat || !held.has(k)) pressed.add(k);
    held.add(k);
  };

  const onKeyup = (e) => {
    if (!GAME_KEYS.includes(e.code)) return;
    held.delete(normalize(e.code));
  };

  window.addEventListener('keydown', onKeydown);
  window.addEventListener('keyup', onKeyup);
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });

  // Call once per fixed step to consume the one-shot presses.
  const consumePressed = () => {
    const p = new Set(pressed);
    pressed.clear();
    return { pressed: p, isHeld: (k) => held.has(k), isPressed: (k) => p.has(k) };
  };

  window.Input = { held, pressed, consumePressed, isPressed: (k) => pressed.has(k), isHeld: (k) => held.has(k) };
})();
