// Finds seeds where the little one dies without help but a simple helper can save it.
// `node find-fights.mjs` searches for every fight, `node find-fights.mjs 5` only for the fifth.
import { FIGHTS, TPS, createFight, step, grab, ticksToHit } from './sim.js';
const LIMIT = TPS * 25;
export const play = (setup, policy) => { const s = createFight(setup); while (!s.over && s.tick < LIMIT) step(s, policy(s)); return s; };
export const nobody = () => null;
export function helper(s) {
  const hero = s.bots[0];
  const threat = s.shots.filter((k) => k.team === 1).map((k) => [ticksToHit(k, hero), k]).filter(([t]) => t < 9).sort((a, b) => a[0] - b[0])[0];
  if (threat) return threat[1].id;
  for (const k of s.shots) for (const b of s.bots) if (b.team && b.alive && k.from !== b.id && ticksToHit(k, b) < 32) return b.id;
  return null;
}
/** A person: notices late, by a different amount each time, lets go late too, and has a trembling hand that can grab the wrong thing. */
export function person(trial, slower = 0) {
  let r = trial * 7919 + 1, now = null, next = null, at = 0;
  const jitter = (lo, hi) => { r = (r * 48271) % 2147483647; return lo + (r % (hi - lo + 1)); };
  return (s) => {
    const hero = s.bots[0];
    const shot = s.shots.filter((k) => k.team === 1).map((k) => [ticksToHit(k, hero), k]).filter(([d]) => d < 26).sort((x, y) => x[0] - y[0])[0]?.[1];
    let want = shot?.id ?? null;
    if (want === null) for (const k of s.shots) for (const b of s.bots) if (want === null && b.team && b.alive && k.from !== b.id && ticksToHit(k, b) < 48) want = b.id;
    if (want !== next) { next = want; at = s.tick + jitter(8, 18) + slower; }
    if (s.tick >= at && now !== next) {
      const e = [...s.bots, ...s.shots].find((x) => x.id === next);
      now = e ? grab(s, e.x + jitter(-20, 20), e.y + jitter(-20, 20))?.id ?? null : null;
      at = s.tick + jitter(8, 18) + slower; // grabbed the wrong thing: notice that late as well
    }
    return now;
  };
}
/** How many people out of `trials` win the fight, and the seconds of lag and of fighting a winner needs on average. */
export function people(setup, slower = 0, trials = 200) {
  const all = Array.from({ length: trials }, (_, i) => play(setup, person(i + 1, slower))), won = all.filter((s) => s.over === 'won');
  const mean = (key) => won.reduce((sum, s) => sum + s[key], 0) / won.length / TPS;
  return { winRate: won.length / all.length, lag: mean('lagTicks'), time: mean('tick') };
}
if (process.argv[1]?.endsWith('find-fights.mjs')) for (const { n, type } of process.argv[2] ? [FIGHTS[process.argv[2] - 1]] : FIGHTS) {
  const good = [];
  for (let seed = 1; seed <= 1500; seed++) {
    const setup = { seed, n, type };
    const a = play(setup, nobody); if (a.over !== 'lost' || a.tick < 150 || a.tick > 480) continue;
    const b = play(setup, helper); if (b.over !== 'won' || b.tick > 840) continue;
    const { winRate, lag, time } = people(setup);
    good.push({ seed, diesAt: +(a.tick / TPS).toFixed(1), wonAt: +time.toFixed(1), lag: +lag.toFixed(2), people: winRate, slowPeople: winRate >= 0.9 ? people(setup, 6).winRate : 0 }); // slowPeople react 0.1 s later
  }
  const hist = {}; good.forEach((x) => { const k = Math.floor(x.people * 5) / 5; hist[k] = (hist[k] || 0) + 1; });
  console.log(`${n} vs 1${type ? `, ${type}` : ''}: ${good.length} candidates, spread of human win rates`, hist);
  console.table(good.filter((x) => x.people >= 0.9).sort((a, b) => b.slowPeople - a.slowPeople).slice(0, 25));
}
