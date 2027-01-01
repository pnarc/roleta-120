const test = require('node:test');
const assert = require('node:assert');
const R = require('../engine.js');

let seed = 7;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const sessions = (k, f) => Array.from({ length: k }, (_, i) => ({ id: 's' + i, nums: Array.from({ length: 120 }, f) }));

test('sem dados não há previsão', () => assert.deepEqual(R.replay([]).next, []));

test('dá 9 números diferentes, por ordem, e as probabilidades somam 1', () => {
  const r = R.replay(sessions(2, () => rnd() * 37 | 0));
  assert.equal(new Set(r.next.map(x => x.n)).size, 9);
  for (let i = 1; i < 9; i++) assert.ok(r.next[i].p <= r.next[i - 1].p + 1e-12);
  assert.ok(Math.abs(r.mix.reduce((a, b) => a + b) - 1) < 1e-9);
});

test('cada acerto é avaliado só com rodadas anteriores', () => {
  const [s] = sessions(1, () => rnd() * 37 | 0), ranks = R.replay([s]).rounds.s0;
  for (let k = 1; k < 120; k++) {
    const before = R.replay([{ id: 'x', nums: s.nums.slice(0, k) }]);
    assert.equal(before.next.findIndex(x => x.n === s.nums[k]) + 1, ranks[k]);
  }
});

test('aprende com uma roleta viciada', () => {
  const r = R.replay(sessions(30, () => rnd() < 0.25 ? [17, 34, 6][rnd() * 3 | 0] : rnd() * 37 | 0));
  assert.ok(r.hits / r.tested > 0.3);
  assert.deepEqual(r.next.slice(0, 3).map(x => x.n).sort((a, b) => a - b), [6, 17, 34]);
});

test('numa roleta justa fica perto do acaso', () => {
  const r = R.replay(sessions(100, () => rnd() * 37 | 0));
  assert.ok(Math.abs(r.hits / r.tested - R.CHANCE) < 0.016);
});

test('com 18 números, os primeiros 9 são os mesmos', () => {
  const s = sessions(3, () => rnd() * 37 | 0), a = R.replay(s), b = R.replay(s, 18);
  assert.equal(a.next.length, 9);
  assert.equal(new Set(b.next.map(x => x.n)).size, 18);
  assert.deepEqual(b.next.slice(0, 9), a.next);
  assert.ok(b.hits > a.hits);
});
