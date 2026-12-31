// Run: node --test test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const R = require('../src/rules.js');
const words = require('../src/words.js');

const setup = (o) => ({ players: 6, imposters: 2, packs: words, ...o });

test('every seat can be imposter and starter, and starting proves nothing', () => {
  const imp = new Set(), start = new Set(), directions = new Set();
  let imposterStarted = false;
  for (let i = 0; i < 3000; i++) {
    const r = R.newRound(setup());
    assert.strictEqual(new Set(r.imposters).size, 2);
    r.imposters.forEach((x) => imp.add(x));
    start.add(r.starter);
    directions.add((r.order[1] - r.order[0] + 6) % 6);
    assert.strictEqual(r.order[0], r.starter);
    assert.strictEqual(new Set(r.order).size, 6);
    imposterStarted ||= r.imposters.includes(r.starter);
    assert.ok(words[r.category].some((w) => w.word === r.word && w.hint === r.hint));
  }
  assert.strictEqual(imp.size, 6);
  assert.strictEqual(start.size, 6);
  assert.deepStrictEqual([...directions].sort(), [1, 5]);
  assert.ok(imposterStarted);
});

test('recent starters sit out', () => {
  for (let players = 3; players <= 12; players++) {
    const recent = [];
    for (let i = 0; i < 200; i++) {
      const { starter } = R.newRound(setup({ players, recentStarters: recent }));
      assert.ok(!recent.slice(-Math.floor(players / 2)).includes(starter));
      recent.push(starter);
    }
  }
});

test('small groups get one imposter', () => {
  assert.strictEqual(R.newRound(setup({ players: 4 })).imposters.length, 1);
  assert.strictEqual(R.newRound(setup({ players: 5 })).imposters.length, 2);
});

test('words do not repeat until the packs run out', () => {
  const packs = { Jobs: words.Jobs };
  let used = ['Pizza'];
  const seen = [];
  for (let i = 0; i < words.Jobs.length; i++) {
    const r = R.newRound(setup({ packs, used, lastCategory: 'Jobs' }));
    seen.push(r.word); used = r.used;
  }
  assert.strictEqual(new Set(seen).size, words.Jobs.length);
  const again = R.newRound(setup({ packs, used }));
  assert.deepStrictEqual(again.used, ['Pizza', again.word]);
});

test('the category changes every round while another has words left', () => {
  let last, used = [];
  for (let i = 0; i < 100; i++) {
    const r = R.newRound(setup({ used, lastCategory: last }));
    assert.notStrictEqual(r.category, last);
    last = r.category; used = r.used;
  }
});

test('every word is in one pack and has a hint that does not contain it', () => {
  const all = Object.values(words).flat();
  assert.strictEqual(new Set(all.map((w) => w.word.toLowerCase())).size, all.length);
  for (const { word, hint } of all) {
    assert.ok(hint, word);
    assert.ok(!word.toLowerCase().split(' ').some((p) => hint.toLowerCase().split(' ').includes(p)), word);
  }
});

test('own words: split, trimmed, no repeats', () => {
  assert.deepStrictEqual(R.parseWords(' Goa trip, goa  trip\nBoss ,,'), [{ word: 'Goa trip' }, { word: 'Boss' }]);
  assert.strictEqual(R.newRound(setup({ packs: { Own: R.parseWords('Boss'), Empty: [] } })).word, 'Boss');
});

test('the group must catch every imposter', () => {
  const r = { imposters: [1, 4] };
  assert.ok(R.allCaught(r, [4, 1]));
  assert.ok(!R.allCaught(r, [1, 2]));
  assert.deepStrictEqual([0, 1].map((s) => R.points(r, s, true)), [1, 0]);
  assert.deepStrictEqual([0, 1].map((s) => R.points(r, s, false)), [0, 2]);
});

test('names: trimmed, unique, capped', () => {
  assert.strictEqual(R.checkName('  Ana  B ', []).name, 'Ana B');
  assert.ok(R.checkName('ana', ['Ana']).error);
  assert.ok(R.checkName('  ', []).error);
  assert.ok(R.checkName('x', Array(12).fill('n')).error);
});

test('each level gives the imposter less help', () => {
  const round = { word: 'Pizza', category: 'Food', hint: 'Share' };
  assert.deepStrictEqual(['easy', 'medium', 'hard'].map((l) => R.clueFor(round, l)), ['Hint: Share', 'Category: Food', '']);
  assert.strictEqual(R.clueFor({ word: 'Boss', category: 'Your own words' }, 'easy'), 'Category: Your own words');
  assert.ok(R.LEVELS.hard.seconds > 0);
});

test('card lines are close in length, so they do not give the imposter away', () => {
  const { crew, imposter } = require('../src/lines.js');
  const lengths = [...crew, ...imposter].map((l) => l.length);
  assert.ok(Math.max(...lengths) - Math.min(...lengths) <= 20);
});
