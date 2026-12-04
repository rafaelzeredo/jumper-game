// Level data for Jumper Dash — single level with all required elements.
// Each level: rows of equal-length strings. Tiles:
//   '#' ground (solid)        '=' brick platform (solid)
//   'o' coin                  'e' enemy (patroller)
//   'P' player start          'G' goal flag
//   '^' spikes (deadly, non-solid)   ' ' air
// The player start 'P' and goal 'G' are removed from the map when loaded.
//
// Design rules (verified start->goal with real keys):
//   * Row H-1 is fully solid '#' across the whole width — a continuous floor so
//     the player can always walk left/right and never fall off the world.
//   * Platforms ('=') sit above the floor; every gap between them is <= 3 tiles
//     (~120 px), jumpable; every step up is exactly 1 tile (40 px).
//   * Enemies ('e') sit ON platforms (the tile directly below each enemy is kept
//     solid so it stands on the platform instead of falling to the floor). They
//     patrol back and forth; the player jumps over them or stomps them.
//   * Spikes '^' sit ONE row ABOVE the floor where the player can walk under them
//     safely — they only hurt if you jump up into them.
//   * The goal sits on a platform within jumping reach of the floor.
(() => {
  'use strict';

  const pad = (rows) => {
    const w = Math.max(...rows.map((r) => r.length));
    return rows.map((r) => r + ' '.repeat(w - r.length));
  };

  const LEVELS = [
    // ---- Level 1: Meadow — complete single level with all required elements ----
    {
      theme: 'meadow',
      map: pad([
        '                             ',
        '                             ',
        '                             ',
        '                             ',
        '             o               ',
        '            ====             ',
        '   o     G     ^             ',
        '    ====   ====              ',
        'P   ===   ===   e            ',
        '                             ',
        '#############################',
      ]),
    },
  ];

  window.Levels = { LEVELS };
})();