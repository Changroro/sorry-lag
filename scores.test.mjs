import assert from 'node:assert/strict';
import { LIMIT, NOBODY, read, newest, save, rename, rankOf, placeOf, cleanName, newDay } from './scores.js';

const box = new Map();
globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
const score = (saved, lag, at, name = 'BOB') => ({ name, saved, lag, at });
const ids = () => read().map((s) => s.at);

// Scores of the three-fight version are left alone and never show up
box.set('sorry-lag-board', JSON.stringify([score(3, 1, 1)])); box.set('sorry-lag-newest', JSON.stringify(score(3, 1, 1)));
assert.deepEqual([read(), newest()], [[], undefined]);
box.clear();

// Order: most fights saved, then least lag, then whoever played first
[score(2, 1, 1), score(3, 9, 2), score(3, 4, 3), score(0, 0, 4), score(3, 4, 5)].forEach(save);
assert.deepEqual(ids(), [3, 5, 2, 1, 4]);
assert.equal(rankOf(score(3, 4, Infinity), read()), 3, 'a score still being played ranks behind an equal one');
assert.equal(rankOf(newest(), read()), 2);

// The name is filled in later and adds no extra row
save(score(3, 1, 6, NOBODY)); assert.equal(read()[0].name, NOBODY);
rename(score(3, 1, 6, 'ZOE')); assert.equal(read()[0].name, 'ZOE'); assert.equal(read().length, 6);

// New day: the old list moves to a dated key, and a name saved late does not bring yesterday's score back
const old = box.get('sorry-lag-board-5');
newDay(); rename(score(3, 1, 6, 'ZOE'));
assert.deepEqual([read(), newest()], [[], undefined]);
assert.deepEqual([...box].map(([k, v]) => [/^sorry-lag-board-5 \d{4}-\d\d-\d\d /.test(k), v]), [[true, old]]);
newDay(); assert.equal(box.size, 1, 'an empty list is not archived');

// The 100 limit: a score that misses the list is still kept as the newest one
for (let i = 1; i <= LIMIT; i++) save(score(3, i, i));
assert.equal(save(score(0, 5, 999)).length, LIMIT + 1);
assert.equal(read().length, LIMIT); assert.ok(!ids().includes(999));
assert.equal(newest().at, 999); assert.equal(placeOf(rankOf(newest(), read())), '100+');
save(score(3, 0.5, 1000)); assert.equal(ids()[0], 1000); assert.ok(!ids().includes(LIMIT), 'the last one drops out');

// Unreadable storage counts as an empty list
for (const bad of ['', '{', 'null', '7', '"x"', '{}', '[null, 1, {"saved":3,"lag":1,"at":1}]']) { box.set('sorry-lag-board-5', bad); assert.deepEqual(read(), [], bad); }
globalThis.localStorage = { getItem() { throw new Error('storage is blocked'); } }; assert.deepEqual(read(), []);

// Name rules
assert.equal(cleanName('AAA'), 'AAA');
for (const bad of ['ASS', 'KKK', 'AB', 'ABCD', 'A1B', 'abc', '', NOBODY]) assert.equal(cleanName(bad), NOBODY, bad);
console.log('Passed: ranking, 100 limit, unreadable storage, name rules, new day');
