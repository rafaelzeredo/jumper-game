// Entity interactions for Jumper Dash: stomping enemies, collecting coins, reaching the goal,
// dying to spikes or falling off. Returns events the main loop acts on.
(() => {
  'use strict';

  const PHYS = window.Physics;
  const Art = window.Art;

  // Call each fixed step while playing. Returns an object describing what happened.
  const updateEntities = (dt, game) => {
    const p = PHYS.player;
    const ev = { stomp: null, coin: 0, goal: false, hurt: false, dead: false };

    // --- enemies: stomp from above defeats them, side touch hurts the player ---
    for (const e of PHYS.enemies) {
      if (!e.alive) continue;
      // stomp: falling onto the top of the enemy
      if (p.vy > 0 && p.y + p.h - e.y < 16 && PHYS.rectOverlap(p, e)) {
        e.alive = false; e.squash = 1;
        p.vy = PHYS.JUMP * 0.6;            // bounce off the enemy
        p.onGround = false;
        ev.stomp = e;
        game.score += 100;
        if (window.sound) window.sound.stomp();
        Art.burst(game.particles, e.x + e.w / 2, e.y + e.h / 2, '#c77dff', 14, 220);
        continue;
      }
      // side / top-touch hurt: player takes damage (with invulnerability)
      if (PHYS.rectOverlap(p, e) && !p.hurtTime) {
        ev.hurt = true;
      }
    }

    // --- coins ---
    for (const c of PHYS.coins) {
      if (!c.taken && PHYS.rectOverlap(p, c)) {
        c.taken = true; ev.coin++; game.score += 20;
        if (window.sound) window.sound.coin();
        Art.burst(game.particles, c.x + c.w / 2, c.y + c.h / 2, '#ffe066', 10, 160);
      }
    }

    // --- goal ---
    if (PHYS.goal && PHYS.rectOverlap(p, PHYS.goal)) {
      ev.goal = true;
      game.score += 300;
      if (window.sound) window.sound.win();
    }

    // --- death: fell off the bottom or touched spikes ---
    if (p.y > PHYS.H * PHYS.TILE + 60) ev.dead = true;
    else if (spikeUnder(p)) ev.dead = true;

    return ev;
  };

  // Is the player standing on a spikes tile?
  const spikeUnder = (p) => {
    const ty = Math.floor((p.y + p.h + 2) / PHYS.TILE);
    const left = Math.floor(p.x / PHYS.TILE), right = Math.floor((p.x + p.w - 1) / PHYS.TILE);
    for (let tx = left; tx <= right; tx++) {
      if (tx >= 0 && tx < PHYS.W && ty >= 0 && ty < PHYS.H) {
        if (PHYS.map[ty][tx] === '^') return true;
      }
    }
    return false;
  };

  // Apply a hurt event: knockback, invulnerability, lose a life.
  const applyHurt = (game) => {
    const p = PHYS.player;
    p.hurtTime = 1.0;
    p.vx = -p.face * 160;
    p.vy = -520;
    p.onGround = false;
    game.lives--;
    if (window.sound) window.sound.hurt();
    Art.burst(game.particles, p.x + p.w / 2, p.y + p.h / 2, '#e94560', 16, 240);
    if (game.shake) game.shake = 0.35;
  };

  // Respawn the player at the level start (kept here so main just calls it).
  const respawnPlayer = () => {
    const p = PHYS.player;
    p.vx = 0; p.vy = 0; p.onGround = false; p.hurtTime = 0;
    // find the start tile again: re-derive from map is not stored, so keep last known start.
    // We store startPos on physics at load.
    if (PHYS.startPos) { p.x = PHYS.startPos.x; p.y = PHYS.startPos.y; }
    else { p.x = PHYS.TILE; p.y = 0; }
  };

  window.Entities = { updateEntities, applyHurt, respawnPlayer, spikeUnder };
})();
