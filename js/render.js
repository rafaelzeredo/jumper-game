// Rendering for Jumper Dash: background, tiles, entities, particles, HUD, overlays.
// Draws once per frame; camera follows the player, clamped to level edges.
(() => {
  'use strict';

  const PHYS = window.Physics;
  const Art = window.Art;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  const draw = (game) => {
    const { width: w, height: h } = canvas;
    ctx.clearRect(0, 0, w, h);

    const camX = game.camera.x;
    const offY = Math.max(0, h - PHYS.H * PHYS.TILE);

    // shake
    const sx = game.shake > 0 ? (Math.random() - 0.5) * game.shake * 14 : 0;
    const sy = game.shake > 0 ? (Math.random() - 0.5) * game.shake * 14 : 0;
    if (game.shake > 0) ctx.translate(sx, sy);

    // background (always draw, even before a level loads)
    const theme = game.theme || 'meadow';
    if (PHYS.map && PHYS.map.length) {
      Art.background(ctx, camX, w, h, game.time, theme);
    } else {
      Art.background(ctx, camX, w, h, game.time, theme);
    }

    if (!PHYS.map || !PHYS.map.length) {
      ctx.restore ? null : null;
      drawTitle(game);
      return;
    }

    // world layer
    ctx.save();
    ctx.translate(-Math.round(camX), offY);

    const x0 = Math.floor(camX / PHYS.TILE) - 1;
    const x1 = x0 + Math.ceil(w / PHYS.TILE) + 3;
    for (let y = 0; y < PHYS.H; y++) {
      for (let x = x0; x <= x1 && x < PHYS.W; x++) {
        const c = PHYS.map[y][x];
        if (c === '#' || c === '=') {
          Art.tile(ctx, c, x * PHYS.TILE, y * PHYS.TILE, PHYS.TILE,
            { top: !PHYS.solidAt(x, y - 1), theme });
        } else if (c === '^') {
          Art.spikes(ctx, x * PHYS.TILE, y * PHYS.TILE, PHYS.TILE);
        }
      }
    }

    for (const c of PHYS.coins) if (!c.taken) Art.coin(ctx, c, game.time);
    for (const e of PHYS.enemies) if (e.alive) Art.enemy(ctx, e, game.time);
    if (PHYS.goal) Art.flag(ctx, PHYS.goal, game.time);
    if (PHYS.player) Art.hero(ctx, PHYS.player, game.time);
    Art.drawParticles(ctx, game.particles);
    ctx.restore();

    // HUD panel inside the canvas (readable on any background)
    Art.hud(ctx, [
      `LEVEL ${game.level + 1} / ${PHYS.LEVEL_COUNT || game.levelTotal}`,
      `COINS ${game.coins}`,
      `SCORE ${game.score}`,
      `LIVES ${Math.max(0, game.lives)}`,
    ]);

    // overlays
    if (game.state === 'paused') drawOverlay(game, 'PAUSED', 'Press P to resume');
    else if (game.state === 'levelcomplete') drawOverlay(game, 'LEVEL COMPLETE', 'Press Enter for the next level');
    else if (game.state === 'gameover') drawOverlay(game, 'GAME OVER', `Final score ${game.score}\nPress Enter to play again`);
    else if (game.state === 'won') drawOverlay(game, 'YOU WIN!', `Final score ${game.score}\nPress Enter to play again`);
  };

  const drawTitle = (game) => {
    Art.hud(ctx, ['JUMPER DASH', 'Arrows / WASD move & jump', 'Space jumps', 'P pauses · R restarts', 'Press Enter to start']);
  };

  const drawOverlay = (game, title, sub) => {
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.font = 'bold 48px system-ui, sans-serif'; ctx.fillText(title, canvas.width / 2, canvas.height / 2 - 14);
    ctx.font = '20px system-ui, sans-serif';
    const lines = String(sub).split('\n');
    lines.forEach((l, i) => ctx.fillText(l, canvas.width / 2, canvas.height / 2 + 34 + i * 26));
    ctx.textAlign = 'left';
  };

  window.Render = { draw };
})();
