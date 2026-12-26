import assert from 'node:assert/strict';
import { FIGHTS, SESSION, TPS, createFight, step } from './sim.js';
import { play, nobody, helper, person, people } from './find-fights.mjs';

/** One shot of the little one, 150 px in front of the enemy and flying straight at it. */
function shootAt(s) {
  const foe = s.bots[1];
  s.shots = [{ id: s.nextId++, kind: 'shot', team: 0, from: 0, r: 9, owed: 0, x: foe.x - 150, y: foe.y, vx: 7.5, vy: 0 }];
  return s.shots[0];
}
/** Steps until the shot is gone or bounced, and returns the names of the events about the enemy. */
function land(s, k, held) {
  const seen = [];
  for (let i = 0; i < 40 && !k.dead && k.vx > 0; i++) { step(s, held); seen.push(...s.events.filter((e) => e.type !== 'shoot' && e.id === 1).map((e) => e.type)); }
  return seen;
}

// Shield: up when not held, down while held, up again after
const guard = createFight({ seed: 1, n: 1, type: 'shield' });
for (let i = 0; i < 2; i++) {
  const k = shootAt(guard);
  assert.deepEqual(land(guard, k, null), ['clang']); assert.ok(guard.bots[1].alive && k.vx < 0, 'the shot flies away again');
  if (!i) for (let j = 0; j < 30; j++) step(guard, j < 20 ? 1 : null); // a hold that ended, caught up, does not leave the shield down
}
assert.deepEqual(land(guard, shootAt(guard), 1), ['down']); assert.equal(guard.over, 'won');
for (let seed = 1; seed <= 200; seed++) assert.equal(play({ seed, n: 1, type: 'shield' }, nobody).bots[1].alive, true, `seed ${seed}: nothing gets past a shield that is never held`);

// Boss: three hits, three shots at once
const boss = createFight({ seed: 1, n: 1, type: 'boss' });
assert.deepEqual([1, 2, 3].map(() => [land(boss, shootAt(boss), 1), boss.bots[1].hp, boss.over]), [[['hurt'], 2, null], [['hurt'], 1, null], [['down'], 0, 'won']]);
const fan = createFight({ seed: 1, n: 1, type: 'boss' });
while (!fan.events.some((e) => e.type === 'shoot' && e.id === 1)) step(fan);
assert.equal(fan.shots.filter((k) => k.team === 1).length, 3);

// The chosen fights
assert.deepEqual(FIGHTS.map((f) => [f.n, f.type]), [[1, undefined], [2, undefined], [1, 'shield'], [3, undefined], [1, 'boss']]);
const PAUSES = 4; // seconds: longest banner before a fight plus the pause after it
let session = 0, easier = 1;
for (const [i, setup] of FIGHTS.entries()) {
  const name = `fight ${i + 1}`, alone = play(setup, nobody), all = people(setup), slow = people(setup, 6).winRate;
  assert.equal(alone.over, 'lost', `${name} must be lost without help`);
  assert.equal(play(setup, helper).over, 'won', `${name} must be won with help`);
  assert.ok(all.winRate >= 0.9, `${name} must be winnable with slow, uneven reactions and a trembling hand`);
  assert.ok(slow <= easier, `${name} must not be easier than the one before`); easier = slow;
  for (const policy of [() => nobody, () => helper, () => person(7)]) assert.deepEqual(play(setup, policy()), play(setup, policy()), 'the same input must give the same result');
  session += alone.tick / TPS + all.time + 2 * PAUSES;
  console.log(`${name}: ${setup.n} ${setup.type ?? 'plain'}, won by ${(all.winRate * 100).toFixed(1)} % (${(slow * 100).toFixed(1)} % when 0.1 s slower), ${all.lag.toFixed(2)} s of lag, ${all.time.toFixed(1)} s long`);
}
assert.ok(session <= SESSION, `losing every fight once must still fit in the session, needs ${session.toFixed(0)} s`);
console.log(`Passed: shield, boss, all ${FIGHTS.length} fights. Losing each one once takes ${session.toFixed(0)} of ${SESSION} s`);
