import assert from 'node:assert/strict';
import { createFight, step } from './sim.js';
import { helper } from './find-fights.mjs';
import { KEEP, film, seenBy } from './replay.js';

/** Films a fight where policy(s) says what is held. Stops when the fight ends or after `ticks`. */
function record(policy, ticks = 1500, seed = 38) {
  const s = createFight({ seed, n: 1 }), tape = [];
  film(tape, s);
  while (!s.over && s.tick < ticks) { step(s, policy(s)); film(tape, s); }
  return { s, tape };
}
const seenTicks = (tape, id = 1) => tape.map((_, i) => tape[seenBy(id, tape, i)].tick);
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

// Frozen on the last received frame while held, back to the truth after
const { tape } = record((s) => (s.tick >= 20 && s.tick < 50 ? 1 : null), 60);
assert.deepEqual(seenTicks(tape), [...range(0, 20), ...Array(30).fill(20), ...range(51, 60)]);
assert.notDeepEqual(tape[50].bots[0], tape[20].bots[0], 'the real fight went on during the freeze');

// Holding anything else does not touch this robot's picture
for (const other of [0, 100, null]) assert.deepEqual(seenTicks(record(() => other, 60).tape), range(0, 60));

// Won while the enemy is held: frozen until the hit, then the picture jumps to its own death
const won = record(helper), end = won.tape.length - 1, before = won.tape[seenBy(1, won.tape, end - 1)];
assert.equal(won.s.over, 'won'); assert.equal(won.tape[end].held, 1);
assert.ok(before.tick < won.tape[end - 1].tick && before.bots[1].alive, 'still frozen one tick before the hit');
assert.equal(seenBy(1, won.tape, end), end); assert.equal(won.tape[end].bots[1].alive, false);

// The tape stays short, and a hold longer than the tape still shows the frame it began on
const long = record((s) => (s.tick >= 20 ? 1 : null), 20 + KEEP * 2).tape;
assert.equal(long.length, KEEP);
assert.deepEqual(new Set(seenTicks(long)), new Set([20]));
const later = record((s) => (s.tick >= 20 && s.tick < 200 ? 1 : null)).tape;
assert.equal(later.length, KEEP);
assert.deepEqual(seenTicks(later), later.map((f) => (f.held === 1 ? 20 : f.tick)), 'let go again while the hold is still on the tape');

// Filming never changes the fight
const plain = createFight({ seed: 38, n: 1 }); while (!plain.over) step(plain, helper(plain));
assert.deepEqual(plain, won.s);
console.log('Passed: frozen while held, jumps to the truth after, bounded tape, fight unchanged');
