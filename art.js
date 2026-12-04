// Art kit for Jumper Dash — original shapes and colours, no image files.
// Load before game.js (defines window.Art). Colours adapted to this game's own look.
(() => {
  'use strict';
  const TAU = Math.PI * 2;

  const grad = (ctx, x0, y0, x1, y1, stops) => {
    const g = ctx.createLinearGradient?.(x0, y0, x1, y1);
    if (!g || !g.addColorStop) return stops[0][1];
    for (const [at, col] of stops) g.addColorStop(at, col);
    return g;
  };
  const rrect = (ctx, x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  const hash = (a, b = 0) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  // Palette for Jumper Dash (three themes: meadow, dusk, cave)
  const THEMES = {
    meadow: {
      sky: ['#4a90d9', '#a8d8f0', '#eafaf4'],
      sun: '#fff3b0', far: '#7aa6c9', mid: '#5f9f7a', near: '#3f8a56', cloud: '#ffffff',
      dirt: '#7a5230', dirtDark: '#5c3b20', grass: '#52b04a', grassLight: '#86d06a',
      brick: '#c9803f', brickDark: '#8a4f22',
    },
    dusk: {
      sky: ['#2b1b4d', '#c4457a', '#ffb36b'],
      sun: '#ffd9a0', far: '#6a3a7a', mid: '#4a2a63', near: '#2f1c4a', cloud: '#ffb0c8',
      dirt: '#4a3550', dirtDark: '#33233a', grass: '#8a63c9', grassLight: '#b494f0',
      brick: '#a0527a', brickDark: '#6b2f52',
    },
    cave: {
      sky: ['#0d1b2a', '#1b2b44', '#2a3d5c'],
      sun: '#6fa8ff', far: '#22344f', mid: '#1a2940', near: '#142033', cloud: '#2f4366',
      dirt: '#4b4f5c', dirtDark: '#333745', grass: '#5fb3a1', grassLight: '#8fe0cc',
      brick: '#7b8296', brickDark: '#4d5368',
    },
  };

  // Background: sky gradient, sun, drifting clouds, three parallax hill layers.
  const background = (ctx, camX, w, h, t = 0, theme = 'meadow') => {
    const th = THEMES[theme] || THEMES.meadow;
    ctx.fillStyle = grad(ctx, 0, 0, 0, h, [[0, th.sky[0]], [0.65, th.sky[1]], [1, th.sky[2]]]);
    ctx.fillRect(0, 0, w, h);
    const sx = w * 0.78 - camX * 0.02, sy = h * 0.2;
    ctx.fillStyle = th.sun; ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.arc(sx, sy, 70, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(sx, sy, 48, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(sx, sy, 32, 0, TAU); ctx.fill();
    ctx.fillStyle = th.cloud; ctx.globalAlpha = 0.85;
    for (let i = 0; i < 7; i++) {
      const span = w + 320, cx = ((i * 263 + t * (6 + i) - camX * 0.15) % span + span) % span - 160,
        cy = 40 + hash(i) * h * 0.32, s = 0.8 + hash(i, 2) * 0.7;
      for (const [dx, dy, r] of [[0, 0, 26], [26, -8, 22], [52, 0, 24], [26, 8, 20], [-22, 6, 18]]) {
        ctx.beginPath(); ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, TAU); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    for (const [par, col, base, amp, wave] of [[0.1, th.far, 0.62, 70, 0.006],
      [0.3, th.mid, 0.74, 55, 0.01], [0.55, th.near, 0.86, 40, 0.016]]) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, h);
      for (let x = 0; x <= w + 8; x += 8)
        ctx.lineTo(x, h * base - Math.sin((x + camX * par) * wave) * amp
          - Math.sin((x + camX * par) * wave * 2.3 + 1) * amp * 0.35);
      ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
    }
  };

  // Tiles: '#' ground (dirt with grass edge), '=' platform (brick). top: nothing solid above.
  const tile = (ctx, kind, x, y, S, opts = {}) => {
    const th = THEMES[opts.theme] || THEMES.meadow, gx = Math.round(x / S), gy = Math.round(y / S);
    if (kind === '#') {
      ctx.fillStyle = th.dirt; ctx.fillRect(x, y, S, S);
      ctx.fillStyle = th.dirtDark;
      for (let i = 0; i < 5; i++) {
        const px = x + 3 + hash(gx, gy + i) * (S - 8),
          py = y + 3 + hash(gy, gx + i * 3) * (S - 8), r = 1.2 + hash(i, gx + gy) * 2;
        ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
      }
      ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(x, y + S - 3, S, 3);
      if (opts.top) {
        ctx.fillStyle = th.grass; ctx.fillRect(x, y, S, 9);
        ctx.fillStyle = th.grassLight; ctx.fillRect(x, y, S, 3);
        for (let i = 0; i < 4; i++) {
          const bx = x + 2 + i * (S / 4) + hash(gx, i) * 3;
          ctx.beginPath(); ctx.moveTo(bx, y + 8);
          ctx.lineTo(bx + 3, y + 8 + 4 + hash(gx, i + 5) * 3);
          ctx.lineTo(bx + 6, y + 8); ctx.fill();
        }
      }
    } else if (kind === '=') {
      ctx.fillStyle = th.brick; ctx.fillRect(x, y, S, S);
      ctx.fillStyle = th.brickDark;
      const rows = 3, rh = S / rows;
      for (let r = 0; r < rows; r++) {
        ctx.fillRect(x, y + r * rh + rh - 1.5, S, 1.5);
        const off = (r + gx) % 2 ? S * 0.25 : S * 0.75;
        ctx.fillRect(x + off - 0.75, y + r * rh, 1.5, rh);
      }
      ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x, y, S, 2); ctx.fillRect(x, y, 2, S);
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x, y + S - 2, S, 2); ctx.fillRect(x + S - 2, y, 2, S);
    }
  };

  // Spikes hazard.
  const spikes = (ctx, x, y, S) => {
    const n = 3, w = S / n;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = grad(ctx, x + i * w, y, x + (i + 1) * w, y, [[0, '#e8edf2'], [1, '#8d99a6']]);
      ctx.beginPath(); ctx.moveTo(x + i * w, y + S);
      ctx.lineTo(x + i * w + w / 2, y + S * 0.3);
      ctx.lineTo(x + (i + 1) * w, y + S); ctx.closePath(); ctx.fill();
    }
  };

  // The hero: small adventurer with cap, scarf, arms, legs, walk/jump/fall poses.
  // p = { x, y, w, h, vx, vy, onGround, face, hurtTime }
  const hero = (ctx, p, t = 0, pal = {}) => {
    const c = {
      skin: '#f2c9a0', cap: '#e5483f', capDark: '#b32d27', shirt: '#2f7fd8', shirtDark: '#235fa6',
      pants: '#33415c', shoes: '#2a2a35', scarf: '#ffcf4a', ...pal,
    };
    const moving = Math.abs(p.vx) > 20, air = !p.onGround;
    const phase = p.x * 0.14, swing = moving && !air ? Math.sin(phase) : 0;
    const bob = moving && !air ? Math.abs(Math.cos(phase)) * 1.6 : Math.sin(t * 3) * 0.6;
    const stretch = air ? Math.max(-0.12, Math.min(0.14, -p.vy / 5200)) : 0;
    const H = p.h;
    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y + p.h);
    ctx.scale(1 + stretch, 1 - stretch * 0.5);
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath(); ctx.ellipse(0, -1, p.w * 0.5, 3, 0, 0, TAU); ctx.fill(); // shadow
    // legs
    ctx.fillStyle = c.pants;
    const l1 = swing * 6, l2 = -swing * 6;
    ctx.beginPath(); ctx.moveTo(-7 + l1, 0); ctx.lineTo(-10 + l1, -H * 0.75);
    ctx.lineTo(-5 + l1, -H * 0.75); ctx.lineTo(-4 + l1, 0); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(7 + l2, 0); ctx.lineTo(10 + l2, -H * 0.75);
    ctx.lineTo(5 + l2, -H * 0.75); ctx.lineTo(4 + l2, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c.shoes;
    ctx.fillRect(-10 + l1, -H * 0.82, 5, 5); ctx.fillRect(5 + l2, -H * 0.82, 5, 5);
    // body
    ctx.fillStyle = c.shirt; ctx.beginPath(); ctx.ellipse(0, -H * 0.62, H * 0.45, H * 0.55, 0, 0, TAU); ctx.fill();
    // scarf
    ctx.fillStyle = c.scarf; ctx.beginPath(); ctx.moveTo(-H * 0.35, -H * 0.95);
    ctx.lineTo(H * 0.35, -H * 0.95); ctx.lineTo(0, -H * 0.6); ctx.closePath(); ctx.fill();
    // arms
    ctx.fillStyle = c.skin;
    ctx.beginPath(); ctx.moveTo(-H * 0.5, -H * 0.75); ctx.lineTo(-H * 0.95, -H * 0.6); ctx.lineTo(-H * 0.95, -H * 0.35); ctx.lineTo(-H * 0.5, -H * 0.5); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(H * 0.5, -H * 0.75); ctx.lineTo(H * 0.95, -H * 0.6); ctx.lineTo(H * 0.95, -H * 0.35); ctx.lineTo(H * 0.5, -H * 0.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c.skin; ctx.beginPath(); ctx.arc(0, -H * 0.7, H * 0.24, 0, TAU); ctx.fill(); // head
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(4, -H * 0.72, 3, 4, 0, 0, TAU); ctx.fill(); // eye white
    ctx.fillStyle = '#1d1d26'; ctx.beginPath(); ctx.arc(5, -H * 0.7, 2, 0, TAU); ctx.fill(); // pupil
    ctx.fillStyle = c.cap; ctx.beginPath(); ctx.arc(0, -H * 0.94, H * 0.25, Math.PI, TAU); ctx.closePath(); ctx.fill(); // cap
    ctx.fillStyle = c.capDark; rrect(ctx, 2.5, -H * 0.98 - 3.5, 10, 3, 1.5); ctx.fill(); // cap brim
    ctx.restore();
  };

  // Enemy: round blob with eyes and feet; squash when stomped via e.squash.
  const enemy = (ctx, e, t = 0, col = '#9a47c9') => {
    const wob = Math.sin(t * 8 + e.x * 0.05) * 1.5, face = e.vx >= 0 ? 1 : -1;
    const squash = Math.max(0, Math.min(1, e.squash || 0));
    ctx.save(); ctx.translate(e.x + e.w / 2, e.y + e.h);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, -1, e.w * 0.5, 3, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = grad(ctx, 0, -e.h, 0, 0, [[0, col], [1, '#5d2380']]);
    ctx.beginPath(); ctx.ellipse(0, -e.h * 0.5 - wob * 0.5 - squash * 6,
      e.w * 0.5 + wob * 0.4, e.h * 0.5 - wob * 0.4 - squash * 8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3a1450'; const step = Math.sin(t * 10 + e.x * 0.1) * 3;
    ctx.beginPath(); ctx.ellipse(-6 + step, -2 - squash * 4, 5, 3, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6 - step, -2 - squash * 4, 5, 3, 0, 0, TAU); ctx.fill();
    for (const dx of [-5, 5]) {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(dx + face * 1.5, -e.h * 0.62 - squash * 4, 4.2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.arc(dx + face * 3, -e.h * 0.62 - squash * 4, 2, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = '#3a1450'; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(-9, -e.h * 0.62 - 7 - squash * 4); ctx.lineTo(-2, -e.h * 0.62 - 4 - squash * 4);
    ctx.moveTo(9, -e.h * 0.62 - 7 - squash * 4); ctx.lineTo(2, -e.h * 0.62 - 4 - squash * 4); ctx.stroke();
    ctx.restore();
  };

  // Coin: spins around vertical axis, bobs, with shine.
  const coin = (ctx, c, t = 0) => {
    const cx = c.x + c.w / 2, cy = c.y + c.h / 2 + Math.sin(t * 3 + c.x) * 2,
      k = Math.abs(Math.cos(t * 4 + c.x * 0.1)), rx = 2 + 6 * k;
    ctx.fillStyle = '#c98a00'; ctx.beginPath(); ctx.ellipse(cx, cy, rx + 1, 9, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = grad(ctx, cx - rx, cy - 8, cx + rx, cy + 8, [[0, '#fff0a0'], [1, '#ffc928']]);
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, 8, 0, 0, TAU); ctx.fill();
    if (k > 0.5) {
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(cx - rx * 0.4, cy - 5, 2, 7);
    }
  };

  // Goal: waving flag on a pole.
  const flag = (ctx, g, t = 0) => {
    const px = g.x + 8, top = g.y, bottom = g.y + g.h;
    ctx.fillStyle = '#d9dee4'; ctx.fillRect(px, top, 4, g.h);
    ctx.fillStyle = '#ffd44a'; ctx.beginPath(); ctx.arc(px + 2, top - 2, 5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e8453c'; ctx.beginPath(); ctx.moveTo(px + 4, top + 4);
    for (let i = 0; i <= 24; i += 4) ctx.lineTo(px + 4 + i, top + 4 + Math.sin(t * 6 + i * 0.3) * 2.5);
    for (let i = 24; i >= 0; i -= 4) ctx.lineTo(px + 4 + i, top + 22 + Math.sin(t * 6 + i * 0.3) * 2.5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(px - 4, bottom - 4, 12, 4);
  };

  // Particles.
  const burst = (list, x, y, color = '#fff', n = 10, speed = 160) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = speed * (0.3 + Math.random() * 0.7);
      list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - speed * 0.4,
        life: 0.5 + Math.random() * 0.4, age: 0, size: 2 + Math.random() * 3, color });
    }
  };
  const stepParticles = (list, dt) => {
    for (let i = list.length - 1; i >= 0; i--) {
      const q = list[i]; q.age += dt; q.vy += 700 * dt; q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.age >= q.life) list.splice(i, 1);
    }
  };
  const drawParticles = (ctx, list) => {
    for (const q of list) {
      ctx.globalAlpha = Math.max(0, 1 - q.age / q.life); ctx.fillStyle = q.color;
      ctx.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size);
    }
    ctx.globalAlpha = 1;
  };

  // HUD panel (used by title/overlay screens inside canvas).
  const hud = (ctx, lines) => {
    ctx.font = 'bold 17px system-ui, sans-serif';
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 24, h = lines.length * 24 + 14;
    ctx.fillStyle = 'rgba(10,20,40,.62)'; rrect(ctx, 12, 12, w, h, 10); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'top';
    lines.forEach((l, i) => ctx.fillText(l, 24, 20 + i * 24));
    ctx.textBaseline = 'alphabetic';
  };

  window.Art = { THEMES, background, tile, spikes, hero, enemy, coin, flag, burst, stepParticles, drawParticles, hud, rrect, grad, hash };
})();
