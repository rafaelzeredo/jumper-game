// Physics for Jumper Dash: fixed-timestep friendly, one-axis-at-a-time collision.
// - Move on X, resolve vs solid tiles; then move on Y, resolve.
// - onGround only set when a downward move is stopped by a tile.
// - Fall speed capped well below a tile per step so nothing tunnels.
(() => {
  'use strict';

  const TILE = 40;
  const GRAVITY = 1500;
  const MAX_FALL = 1100;            // px/s; per step (1/120s) ≈ 9px < tile
  const MOVE_ACCEL = 2300;
  const AIR_ACCEL = 1400;
  const FRICTION = 1900;
  const MAX_RUN = 270;
  const JUMP = -790;
  const COYOTE = 0.10;              // seconds to jump after leaving a ledge
  const BUFFER = 0.12;              // seconds to buffer a jump before landing
  const JUMP_CUT_CAP = -300;        // releasing jump early caps upward speed

  // The current level's tile map (array of strings) and size in tiles.
  let map = [], W = 0, H = 0;

  const solidAt = (tx, ty) => {
    if (tx < 0 || tx >= W) return true;   // side walls are solid
    if (ty < 0 || ty >= H) return false;  // top: can jump out; bottom: death handled elsewhere
    const c = map[ty][tx];
    return c === '#' || c === '=';
  };

  const setTile = (x, y, ch) => { map[y] = map[y].slice(0, x) + ch + map[y].slice(x + 1); };

  // Entities populated by loadLevel.
  let player = null, enemies = [], coins = [], goal = null;

  const loadLevel = (idx, themes) => {
    const rows = themes[idx].slice();
    map = rows;
    H = map.length;
    W = Math.max(...map.map((r) => r.length));
    player = {
      x: 0, y: 0, w: 26, h: 34, vx: 0, vy: 0,
      onGround: false, face: 1, coyote: 0, buffer: 0, hurtTime: 0,
    };
    enemies = []; coins = []; goal = null;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const c = map[y][x], px = x * TILE, py = y * TILE;
        if (c === 'P') { player.x = px + 6; player.y = py; setTile(x, y, ' ');
        Physics.startPos = { x: px + 6, y: py }; }
        else if (c === 'G') {
          // Flag pole reaches down to the floor so the player can touch it at
          // ground level no matter which row the goal marker sits on.
          const gy = y;
          goal = { x: px + 8, y: py - TILE * 2, w: 16, h: (H - gy + 2) * TILE };
          setTile(x, y, ' ');
        } else if (c === 'o') {
          coins.push({ x: px + 12, y: py + 10, w: 16, h: 16, taken: false });
          setTile(x, y, ' ');
        } else if (c === 'e') {
          // Enemy stands on this tile; keep the tile solid so it doesn't fall
          // through air onto the player's path.
          enemies.push({ x: px + 4, y: py + 4, w: 30, h: 30, vx: -60, vy: 0, alive: true, squash: 0 });
        }
      }
    }
    // Clamp the start so the player never spawns inside a wall.
    if (player.x < TILE) player.x = TILE;
    if (player.x + player.w > W * TILE - TILE) player.x = W * TILE - TILE - player.w;
  };

  // Move horizontally and stop at the first solid tile. Returns direction of hit (1, -1, 0).
  const moveX = (b, dt) => {
    b.x += b.vx * dt;
    const top = Math.floor(b.y / TILE), bottom = Math.floor((b.y + b.h - 1) / TILE);
    if (b.vx > 0) {
      const tx = Math.floor((b.x + b.w) / TILE);
      for (let ty = top; ty <= bottom; ty++) if (solidAt(tx, ty)) {
        b.x = tx * TILE - b.w; b.vx = 0; return 1;
      }
    } else if (b.vx < 0) {
      const tx = Math.floor(b.x / TILE);
      for (let ty = top; ty <= bottom; ty++) if (solidAt(tx, ty)) {
        b.x = (tx + 1) * TILE; b.vx = 0; return -1;
      }
    }
    return 0;
  };

  // Move vertically and stop at the first solid tile. Sets onGround when landing.
  const moveY = (b, dt) => {
    b.y += b.vy * dt;
    b.onGround = false;
    const left = Math.floor(b.x / TILE), right = Math.floor((b.x + b.w - 1) / TILE);
    if (b.vy > 0) {
      const ty = Math.floor((b.y + b.h) / TILE);
      for (let tx = left; tx <= right; tx++) if (solidAt(tx, ty)) {
        b.y = ty * TILE - b.h; b.vy = 0; b.onGround = true; return 1;
      }
    } else if (b.vy < 0) {
      const ty = Math.floor(b.y / TILE);
      for (let tx = left; tx <= right; tx++) if (solidAt(tx, ty)) {
        b.y = (ty + 1) * TILE; b.vy = 0; return -1;
      }
    }
    return 0;
  };

  const updatePlayer = (dt, input) => {
    const p = player;
    if (!p) return;
    // --- horizontal ---
    const accel = p.onGround ? MOVE_ACCEL : AIR_ACCEL;
    const target = ((input.isHeld('ArrowRight') ? 1 : 0) - (input.isHeld('ArrowLeft') ? 1 : 0)) * MAX_RUN;
    if (target !== 0) p.face = target > 0 ? 1 : -1;
    if (target > p.vx) p.vx = Math.min(p.vx + accel * dt, target);
    else if (target < p.vx) p.vx = Math.max(p.vx - accel * dt, target);
    else if (target === 0) {
      const f = FRICTION * dt;
      if (p.vx > 0) p.vx = Math.max(0, p.vx - f);
      else if (p.vx < 0) p.vx = Math.min(0, p.vx + f);
    }
    p.vx = Math.max(-MAX_RUN, Math.min(MAX_RUN, p.vx));

    // --- jump input (coyote + buffer) ---
    if (input.isPressed('Space') || input.isPressed('ArrowUp')) p.buffer = BUFFER;
    if (p.buffer > 0) p.buffer -= dt;
    if (p.onGround) p.coyote = COYOTE; else p.coyote = Math.max(0, p.coyote - dt);

    const jumpNow = p.buffer > 0;
    if (jumpNow && (p.onGround || p.coyote > 0)) {
      p.vy = JUMP;
      p.onGround = false;
      p.coyote = 0;
      p.buffer = 0;
      if (window.sound) window.sound.jump();
    }
    // Variable jump height: releasing the key early cuts the upward speed.
    if ((!input.isHeld('Space') && !input.isHeld('ArrowUp')) && p.vy < JUMP_CUT_CAP) {
      p.vy = JUMP_CUT_CAP;
    }

    // --- gravity ---
    p.vy = Math.min(MAX_FALL, p.vy + GRAVITY * dt);

    // --- move, one axis at a time ---
    moveX(p, dt);
    moveY(p, dt);

    if (p.hurtTime > 0) p.hurtTime -= dt;
  };

  // Patrol an enemy: move, turn at walls and ledges.
  const updateEnemy = (e, dt) => {
    if (!e.alive) return;
    e.vy = Math.min(MAX_FALL, e.vy + GRAVITY * dt);
    e.hitWall = moveX(e, dt);
    moveY(e, dt);
    const ahead = e.vx > 0 ? e.x + e.w + 2 : e.x - 2;
    const foot = Math.floor((e.y + e.h + 2) / TILE);
    const atWall = e.hitWall !== 0;
    const atLedge = e.onGround && !solidAt(Math.floor(ahead / TILE), foot);
    if (atWall || atLedge) e.vx = -e.vx;
  };

  const rectOverlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  window.Physics = {
    TILE, GRAVITY, MAX_FALL, MAX_RUN, JUMP, COYOTE, BUFFER,
    solidAt, loadLevel, updatePlayer, updateEnemy, rectOverlap,
    get player() { return player; },
    get enemies() { return enemies; },
    get coins() { return coins; },
    get goal() { return goal; },
    get map() { return map; },
    get W() { return W; },
    get H() { return H; },
  };
})();
