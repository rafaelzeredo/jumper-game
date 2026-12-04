// Jumper Dash — main: states, fixed-timestep loop, sound, test interface.
(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  const PHYS = window.Physics;
  const Input = window.Input;
  const Entities = window.Entities;
  const Render = window.Render;
  const Art = window.Art;

  // ---- sound: tiny synthesised effects; initialised after first key press ----
  let ac = null;
  const soundUnlock = () => {
    if (!ac) {
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; }
    }
    if (ac && ac.state === 'suspended') ac.resume();
  };
  const beep = (f1, f2, dur, type = 'square', vol = 0.08) => {
    if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, ac.currentTime);
    o.frequency.exponentialRampToValueAtTime(f2, ac.currentTime + dur);
    g.gain.setValueAtTime(vol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination);
    o.start(); o.stop(ac.currentTime + dur);
  };
  const sound = {
    unlock: soundUnlock,
    jump: () => beep(300, 620, 0.14),
    coin: () => beep(900, 1450, 0.09, 'triangle'),
    stomp: () => beep(520, 140, 0.12),
    hurt: () => beep(220, 55, 0.3, 'sawtooth'),
    win: () => beep(500, 1250, 0.4, 'triangle'),
  };
  window.sound = sound;

  // ---- game state ----
  const game = {
    state: 'title',      // title | playing | paused | levelcomplete | gameover | won
    level: 0,
    levelCount: 4,
    score: 0,
    lives: 3,
    coins: 0,
    theme: 'meadow',
    time: 0,
    shake: 0,
    particles: [],
    levelTotal: 4,
    get camera() { return { x: Math.round(PHYS.camX || 0), offY: Math.max(0, canvas.height - (PHYS.H || 0) * PHYS.TILE) }; },
  };

  PHYS.camX = 0;

  const setHud = () => {
    const el = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
    el('hud-level', game.level + 1);
    el('hud-total', game.levelCount);
    el('hud-coins', game.coins);
    el('hud-score', game.score);
    el('hud-lives', Math.max(0, game.lives));
  };

  const modal = document.getElementById('modal');
  const modalTitle = document.getElementById('modal-title');
  const modalText = document.getElementById('modal-text');
  const modalStats = document.getElementById('modal-stats');
  const modalBtn = document.getElementById('modal-btn');

  const showModal = (title, text, stats, btnLabel, onClick) => {
    modalTitle.textContent = title;
    modalText.textContent = text;
    modalStats.textContent = stats;
    modalBtn.textContent = btnLabel;
    modal.classList.add('show');
    modal.onclick = null;
    modalBtn.onclick = (e) => { e.stopPropagation(); modal.classList.remove('show'); if (onClick) onClick(); };
    modal.onclick = () => { modal.classList.remove('show'); if (onClick) onClick(); };
  };

  const hideModal = () => modal.classList.remove('show');

  // ---- level loading ----
  const loadLevel = (idx) => {
    const themes = window.Levels.LEVELS.map((l) => l.map);
    PHYS.loadLevel(idx, themes);
    game.theme = window.Levels.LEVELS[idx].theme;
    game.levelCount = window.Levels.LEVELS.length;
    game.levelTotal = window.Levels.LEVELS.length;
    PHYS.camX = 0;
    setHud();
  };

  const startGame = () => {
    game.state = 'playing';
    game.level = 0;
    game.score = 0;
    game.lives = 3;
    game.coins = 0;
    game.particles = [];
    game.shake = 0;
    sound.unlock();
    loadLevel(0);
    hideModal();
  };

  const nextLevel = () => {
    if (game.level + 1 < game.levelCount) {
      game.level++;
      game.coins = 0;
      loadLevel(game.level);
      game.state = 'playing';
      hideModal();
    } else {
      game.state = 'won';
      showModal('YOU WIN!', `You cleared all ${game.levelCount} levels!`,
        `Final score: ${game.score}`, 'Play Again', startGame);
    }
  };

  // Hurt the player: knockback + invulnerability. Respawn at level start with a life lost.
  const hurtPlayer = () => {
    const p = PHYS.player;
    game.lives--;
    setHud();
    if (game.lives <= 0) {
      game.state = 'gameover';
      showModal('GAME OVER', 'You ran out of lives.',
        `Final score: ${game.score}`, 'Play Again', startGame);
    } else {
      p.hurtTime = 1.0;
      p.vx = -p.face * 160;
      p.vy = -520;
      p.onGround = false;
      Entities.respawnPlayer();
      p.hurtTime = 1.0;          // invulnerable after respawn
      sound.hurt();
      Art.burst(game.particles, p.x + p.w / 2, p.y + p.h / 2, '#e94560', 16, 240);
      game.shake = 0.35;
    }
  };

  // ---- fixed-timestep step (one physics tick) ----
  const STEP = 1 / 120;
  let last = performance.now(), acc = 0;

  const step = (dt) => {
    if (game.state !== 'playing') return;

    const input = Input.consumePressed();

    PHYS.updatePlayer(dt, input);
    for (const e of PHYS.enemies) PHYS.updateEnemy(e, dt);

    const ev = Entities.updateEntities(dt, game);

    if (ev.hurt && !PHYS.player.hurtTime) hurtPlayer();
    if (ev.dead) { hurtPlayer(); return; }
    if (ev.goal) {
      game.state = 'levelcomplete';
      showModal('LEVEL COMPLETE', `Level ${game.level + 1} complete!`,
        `Coins: ${ev.coin}  Score: +${ev.coin * 20 + 100}`, 'Next Level', nextLevel);
      return;
    }

    // collect coins into the running total
    game.coins += ev.coin;
    game.score += ev.coin * 20;

    // camera follows the player
    const p = PHYS.player;
    const target = p.x + p.w / 2 - canvas.width / 2;
    PHYS.camX += (target - PHYS.camX) * Math.min(1, dt * 8);
    PHYS.camX = Math.max(0, Math.min(PHYS.W * PHYS.TILE - canvas.width, PHYS.camX));

    // screen shake decay
    if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 2);

    Art.stepParticles(game.particles, dt);
    game.time += dt;
    setHud();
  };

  const frame = (now) => {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (acc >= STEP) { step(STEP); acc -= STEP; }
    Render.draw(game);
    requestAnimationFrame(frame);
  };

  // ---- one-shot input: start / pause / restart ----
  window.addEventListener('keydown', (e) => {
    const c = e.code;
    if (c === 'Enter' || c === 'NumpadEnter') {
      e.preventDefault();
      if (game.state === 'title') { sound.unlock(); startGame(); }
      else if (game.state === 'levelcomplete') { nextLevel(); }
      else if (game.state === 'gameover') { startGame(); }
      else if (game.state === 'won') { startGame(); }
    }
    if (c === 'KeyP' || c === 'Escape') {
      e.preventDefault();
      if (game.state === 'playing') { game.state = 'paused'; showModal('PAUSED', 'Press P to resume', '', 'Resume', () => { game.state = 'playing'; }); }
      else if (game.state === 'paused') { game.state = 'playing'; hideModal(); }
    }
    if (c === 'KeyR') {
      e.preventDefault();
      if (game.state === 'playing' || game.state === 'paused') { startGame(); }
    }
  });

  // modal clicks
  modalBtn.addEventListener('click', (e) => { e.stopPropagation(); });
  modal.addEventListener('click', () => {
    if (game.state === 'title') { sound.unlock(); startGame(); }
    else if (game.state === 'levelcomplete') { nextLevel(); }
    else if (game.state === 'gameover') { startGame(); }
    else if (game.state === 'won') { startGame(); }
  });

  // ---- test interface: read-only getters over the real objects ----
  Object.defineProperties(game, {
    player: { enumerable: true, get: () => {
      const p = PHYS.player;
      return p ? { x: p.x, y: p.y, vx: p.vx, vy: p.vy, onGround: p.onGround, face: p.face, hurtTime: p.hurtTime } : null;
    } },
    camera: { enumerable: true, get: () => ({ x: PHYS.camX, offY: Math.max(0, canvas.height - (PHYS.H || 0) * PHYS.TILE) }) },
    enemies: { enumerable: true, get: () => PHYS.enemies.map((e) => ({ x: e.x, y: e.y, w: e.w, h: e.h, vx: e.vx, alive: e.alive, squash: e.squash || 0 })) },
    coinsLeft: { enumerable: true, get: () => PHYS.coins.filter((c) => !c.taken).length },
  });
  window.game = game;

  // kick off
  sound.unlock();
  showModal('JUMPER DASH', 'Run, jump, stomp and reach the flag.',
    'Arrows / WASD move and jump · Space jumps · P pauses · R restarts', 'Start Game', startGame);
  requestAnimationFrame(frame);
})();
