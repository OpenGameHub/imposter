// Run: node --test test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const R = require('../src/rules.js');
const words = require('../src/words.js');

const setup = (o) => ({ players: 6, imposters: 2, categories: Object.keys(words), words, used: [], ...o });

test('every seat can be imposter and starter, and imposters are distinct', () => {
  const imp = new Set(), start = new Set();
  let imposterStarted = false;
  for (let i = 0; i < 3000; i++) {
    const r = R.newRound(setup());
    assert.strictEqual(new Set(r.imposters).size, 2);
    r.imposters.forEach((x) => imp.add(x));
    start.add(r.starter);
    imposterStarted ||= r.imposters.includes(r.starter);
    assert.ok(words[r.category].includes(r.word));
  }
  assert.strictEqual(imp.size, 6);
  assert.strictEqual(start.size, 6);
  assert.ok(imposterStarted);
});

test('small groups get one imposter', () => {
  assert.strictEqual(R.newRound(setup({ players: 4 })).imposters.length, 1);
  assert.strictEqual(R.newRound(setup({ players: 5 })).imposters.length, 2);
});

test('words do not repeat until the pack runs out', () => {
  let used = ['Pizza'];
  const seen = [];
  for (let i = 0; i < words.Jobs.length; i++) {
    const r = R.newRound(setup({ categories: ['Jobs'], used }));
    seen.push(r.word); used = r.used;
  }
  assert.strictEqual(new Set(seen).size, words.Jobs.length);
  const again = R.newRound(setup({ categories: ['Jobs'], used }));
  assert.deepStrictEqual(again.used, ['Pizza', again.word]);
});

test('no word is in two packs', () => {
  const all = Object.values(words).flat();
  assert.strictEqual(new Set(all).size, all.length);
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
