Jumper Dash — design

One-sentence idea: a tight 2D platformer where a small adventurer runs, jumps and stomps through four themed levels, collecting coins and reaching a flag to win, with lives and game over.

Core mechanic / fun: precise jump (coyote time + jump buffer + variable jump height by release), stomp enemies to bounce, collect coins, reach the flag. Increasing difficulty per level (wider gaps, spikes, more enemies, tighter platforms).

Controls: Arrow keys / WASD move and jump; Space jumps; Enter starts / continues / plays again; P pauses; R restarts.

Scenes: title → playing → (pause overlay) → level complete → next level … → won; game over when lives reach 0. Enter on win/game-over screens starts a new game at level 0 directly.

Levels (4), strings of tiles, all rows same length, wider than the screen:
1 Meadow — gentle intro, low platforms, few ground enemies, coins, goal on solid ground.
2 Dusk — wider gaps, spikes, two patrolling enemies, more coins.
3 Cave — tighter platforming, spike pits, three enemies, fewer safe spots.
4 Cave/dusk finale — longest level, spikes + enemies combined, final flag.

Visuals (adapted art kit, meadow/cave/dusk themes): gradient sky, sun, drifting clouds, three hill layers; textured ground (dirt + grass) and brick platforms; hero with face, cap, scarf, walk/jump/fall poses; blob enemies with eyes; spinning coins; waving flag; spikes; particle bursts on coin/stomp/jump; screen shake on hurt; HUD panel with level/score/lives.

Technology: plain JavaScript, classic <script src> tags in order, no libraries/CDN. Files: index.html, art.js, js/input.js, js/levels.js, js/physics.js, js/entities.js, js/render.js, js/main.js. Fixed-timestep loop (1/120 s), one-axis-at-a-time collision, camera clamped to level edges, Web Audio beeps after first key press.

Stages: (1) loop + background + hero stands on floor; (2) move + jump; (3) tile levels, camera, goal, level switching; (4) enemies, spikes, coins, lives, game over, win; (5) HUD, sound, polish, title screen, responsive CSS; test each stage by playing with real keys.

Risks & tests: collision (falls through floor) — verify onGround true and y steady after idle; level difficulty — walk every level start→goal with real keys, no shortcuts.
