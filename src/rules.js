// Every game decision lives here. Classic browser script (window.ImposterRules) and Node module.
(function (root) {
  'use strict';
  const MIN_PLAYERS = 3;
  const MAX_PLAYERS = 12;
  // Two imposters among four players would already be half the table.
  const maxImposters = (players) => (players >= 5 ? 2 : 1);

  // Returns the cleaned name, or an error the player can act on.
  function checkName(raw, names) {
    const name = raw.trim().replace(/\s+/g, ' ');
    if (!name) return { error: 'Type a name first.' };
    if (names.length >= MAX_PLAYERS) return { error: `${MAX_PLAYERS} players is the limit.` };
    if (names.some((n) => n.toLowerCase() === name.toLowerCase())) return { error: `${name} is already in. Add an initial.` };
    return { name };
  }

  // used: words already played. They come back only when the chosen packs run out.
  function newRound({ players, imposters, categories, words, used }, rand = Math.random) {
    const all = categories.flatMap((category) => words[category].map((word) => ({ category, word })));
    const fresh = all.filter((w) => !used.includes(w.word));
    const pool = fresh.length ? fresh : all;
    const pick = pool[Math.floor(rand() * pool.length)];
    const seats = Array.from({ length: players }, (_, i) => i);
    const chosen = [];
    for (let i = 0; i < Math.min(imposters, maxImposters(players)); i++) {
      chosen.push(seats.splice(Math.floor(rand() * seats.length), 1)[0]);
    }
    return {
      ...pick,
      imposters: chosen.sort((a, b) => a - b),
      // Chosen from everyone: skipping imposters would prove the starter innocent.
      starter: Math.floor(rand() * players),
      used: fresh.length ? [...used, pick.word] : [...used.filter((u) => !all.some((w) => w.word === u)), pick.word],
    };
  }

  const allCaught = (round, accused) => round.imposters.every((i) => accused.includes(i));

  // Group win: 1 point for each non-imposter. Imposter win: 2 points for each imposter.
  const points = (round, seat, groupWon) => {
    const isImposter = round.imposters.includes(seat);
    return groupWon ? (isImposter ? 0 : 1) : (isImposter ? 2 : 0);
  };

  const api = { MIN_PLAYERS, MAX_PLAYERS, maxImposters, checkName, newRound, allCaught, points };
  root.ImposterRules = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
