// Every game decision lives here. Classic browser script (window.ImposterRules) and Node module.
(function (root) {
  'use strict';
  const MIN_PLAYERS = 3;
  const MAX_PLAYERS = 12;
  // Two imposters among four players would already be half the table.
  const maxImposters = (players) => (players >= 5 ? 2 : 1);

  // How much help the imposter gets, and how long each clue may take (0: no limit).
  const LEVELS = {
    easy: { sees: 'hint', seconds: 0 },
    medium: { sees: 'category', seconds: 0 },
    hard: { sees: 'nothing', seconds: 15 },
  };

  // What the imposter's card says about the word. Own words have no hint, so they show the category.
  function clueFor(round, level) {
    const { sees } = LEVELS[level];
    if (sees === 'nothing') return '';
    return sees === 'hint' && round.hint ? `Hint: ${round.hint}` : `Category: ${round.category}`;
  }

  // Returns the cleaned name, or an error the player can act on.
  function checkName(raw, names) {
    const name = raw.trim().replace(/\s+/g, ' ');
    if (!name) return { error: 'Who’s that? Type a name first.' };
    if (names.length >= MAX_PLAYERS) return { error: `${MAX_PLAYERS} players is all we can fit.` };
    if (names.some((n) => n.toLowerCase() === name.toLowerCase())) return { error: `${name} is already playing. Try a nickname?` };
    return { name };
  }

  // Whole number from 0 to n - 1, from the system's random source.
  const randomInt = (n) => root.crypto.getRandomValues(new Uint32Array(1))[0] % n;

  function shuffle(list, rand = randomInt) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = rand(i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  // The player's own words: split on commas and lines, no repeats.
  function parseWords(text) {
    const seen = new Set();
    return text.split(/[,\n]/).map((w) => w.trim().replace(/\s+/g, ' ').slice(0, 24))
      .filter((w) => w && !seen.has(w.toLowerCase()) && seen.add(w.toLowerCase()))
      .map((word) => ({ word }));
  }

  // packs: { category: [{ word, hint }] }. used: words already played; they come back only when
  // every chosen pack runs out. recentStarters: seats that started lately, newest last.
  function newRound({ players, imposters, packs, used = [], lastCategory, recentStarters = [] }, rand = randomInt) {
    const all = Object.keys(packs).filter((c) => packs[c].length);
    const isFresh = (w) => !used.includes(w.word);
    let open = all.filter((c) => packs[c].some(isFresh));
    let kept = used;
    if (!open.length) {
      open = all;
      kept = used.filter((u) => !all.some((c) => packs[c].some((w) => w.word === u)));
    }
    // Category first, so a big pack does not crowd out a small one, and never twice in a row.
    if (open.length > 1) open = open.filter((c) => c !== lastCategory);
    const category = open[rand(open.length)];
    const pool = packs[category].filter((w) => !kept.includes(w.word));
    const { word, hint } = pool[rand(pool.length)];

    const seats = Array.from({ length: players }, (_, i) => i);
    // Recent starters sit out, so the start moves around. This depends only on past starts,
    // never on who the imposter is, so it proves nothing.
    const resting = recentStarters.slice(-Math.floor(players / 2));
    const ready = seats.filter((s) => !resting.includes(s));
    const starter = ready[rand(ready.length)];
    const step = rand(2) ? 1 : players - 1;
    return {
      category, word, hint,
      imposters: shuffle(seats, rand).slice(0, Math.min(imposters, maxImposters(players))).sort((a, b) => a - b),
      starter,
      order: seats.map((k) => (starter + k * step) % players),
      used: [...kept, word],
    };
  }

  const allCaught = (round, accused) => round.imposters.every((i) => accused.includes(i));

  // Group win: 1 point for each non-imposter. Imposter win: 2 points for each imposter.
  const points = (round, seat, groupWon) => {
    const isImposter = round.imposters.includes(seat);
    return groupWon ? (isImposter ? 0 : 1) : (isImposter ? 2 : 0);
  };

  const api = { MIN_PLAYERS, MAX_PLAYERS, LEVELS, clueFor, maxImposters, checkName, shuffle, parseWords, newRound, allCaught, points };
  root.ImposterRules = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
