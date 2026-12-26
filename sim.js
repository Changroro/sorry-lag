// Deterministic fight: same seed + same holds = same result, so every visitor gets the same match.
export const W = 1280, H = 720, TPS = 60;
/** The whole session, in order. Seeds come from find-fights.mjs, and test.mjs checks them. */
export const FIGHTS = [{ seed: 46, n: 1 }, { seed: 1236, n: 2 }, { seed: 197, n: 1, type: 'shield' }, { seed: 912, n: 3 }, { seed: 1446, n: 1, type: 'boss' }];
export const SESSION = 120; // seconds
export const SHIELD = 52; // distance from the shield bot's centre to its shield
const PAD = 70, R = { bot: 30, shield: 30, boss: 64, shot: 9 }, SHOT_SPEED = 7.5, AIM = 48, LOCK = 14, CATCH_UP = 2, FAN = 0.24;
const DODGE = { bot: 34, shield: 0, boss: 16 }; // ticks of warning an enemy needs: the shield bot trusts its shield, the boss is slow

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function rand(e) { // mulberry32, one stream per bot so lagging one never reshuffles the others
  let t = (e.rng = (e.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function bot(id, team, x, y, seed, type = 'bot') {
  const b = { id, kind: 'bot', type, team, x, y, vx: 0, vy: 0, r: R[type], hp: type === 'boss' ? 3 : 1, alive: true, owed: 0, aim: 0, ang: team ? Math.PI : 0, guard: Math.PI, rng: (seed * 7919 + id * 104729) | 0, dir: 1, turn: 0, cool: 0 };
  b.dir = rand(b) < 0.5 ? -1 : 1;
  b.cool = (team ? 40 : 55) + rand(b) * 50;
  return b;
}

export function createFight({ seed, n, type }) {
  const bots = [bot(0, 0, 260, H / 2, seed)];
  for (let i = 0; i < n; i++) bots.push(bot(i + 1, 1, W - 260 - (i % 2) * 90, (H * (i + 1)) / (n + 1), seed, type));
  return { tick: 0, bots, shots: [], nextId: 100, lagTicks: 0, events: [], over: null };
}

export const everything = (s) => [...s.bots.filter((b) => b.alive), ...s.shots];

/** What a pointer at x, y grabs: the nearest thing, or null. */
export function grab(s, x, y) {
  const list = everything(s).map((e) => [Math.hypot(e.x - x, e.y - y) - e.r, e]).filter(([d]) => d < 34).sort((a, b) => a[0] - b[0]);
  return list[0]?.[1] ?? null;
}

/** The direction of every shot a robot fires at once. */
export const barrels = (b) => (b.type === 'boss' ? [b.ang - FAN, b.ang, b.ang + FAN] : [b.ang]);

/** Ticks until the shot touches the target if the target stands still, or Infinity. */
export function ticksToHit(shot, t) {
  const dx = t.x - shot.x, dy = t.y - shot.y, along = (dx * shot.vx + dy * shot.vy) / SHOT_SPEED;
  if (along < 0) return Infinity;
  return Math.abs(dx * shot.vy - dy * shot.vx) / SHOT_SPEED > t.r + R.shot ? Infinity : along / SHOT_SPEED;
}

function stepBot(s, b) {
  const foes = s.bots.filter((o) => o.alive && o.team !== b.team);
  if (!foes.length) return;
  const foe = foes.reduce((a, c) => (dist(b, c) < dist(b, a) ? c : a));
  const toFoe = Math.atan2(foe.y - b.y, foe.x - b.x);
  b.guard = toFoe;
  if (--b.turn <= 0) { b.dir = -b.dir; b.turn = 50 + rand(b) * 80; }

  const danger = s.shots.find((k) => k.from !== b.id && ticksToHit(k, b) < (b.team ? DODGE[b.type] : 13));
  let speed = b.aim > 0 ? 0.7 : b.team ? 1.9 : 2.3, a = toFoe + (Math.PI / 2) * b.dir;
  if (danger) {
    const side = Math.sign((b.x - danger.x) * danger.vy - (b.y - danger.y) * danger.vx) || 1;
    a = Math.atan2(-danger.vx * side, danger.vy * side);
    speed = b.team ? 3.4 : 2.6;
  }
  const gap = dist(b, foe), pull = danger ? 0 : gap > 520 ? 1 : gap < 300 ? -1 : 0;
  b.vx = Math.cos(a) * speed + Math.cos(toFoe) * pull;
  b.vy = Math.sin(a) * speed + Math.sin(toFoe) * pull;
  const nx = b.x + b.vx, ny = b.y + b.vy;
  const pad = PAD + b.r - R.bot;
  if (nx < pad || nx > W - pad || ny < pad + 40 || ny > H - pad) { b.dir = -b.dir; b.turn = 60; }
  b.x = clamp(nx, pad, W - pad);
  b.y = clamp(ny, pad + 40, H - pad);

  if (b.aim > 0) {
    if (b.aim > LOCK) {
      const lead = gap / SHOT_SPEED + LOCK;
      b.ang = Math.atan2(foe.y + foe.vy * lead * 0.8 - b.y, foe.x + foe.vx * lead * 0.8 - b.x);
    }
    if (--b.aim === 0) {
      for (const a of barrels(b)) s.shots.push({ id: s.nextId++, kind: 'shot', team: b.team, from: b.id, r: R.shot, owed: 0, x: b.x + Math.cos(a) * (b.r + 16), y: b.y + Math.sin(a) * (b.r + 16), vx: Math.cos(a) * SHOT_SPEED, vy: Math.sin(a) * SHOT_SPEED });
      s.events.push({ type: 'shoot', id: b.id });
      b.cool = 55 + rand(b) * 55;
    }
  } else if (--b.cool <= 0) b.aim = AIM;
  else b.ang = toFoe;
}

/** True when the shot runs into the front of a shield that is up. A lagging shield is down. */
function blocked(s, b, k) {
  const dx = k.x - b.x, dy = k.y - b.y;
  return b.type === 'shield' && b.alive && b.id !== s.held && b.id !== k.from && Math.hypot(dx, dy) < SHIELD + k.r
    && dx * k.vx + dy * k.vy < 0 && dx * Math.cos(b.guard) + dy * Math.sin(b.guard) > 0;
}

function stepShot(s, k) {
  k.x += k.vx; k.y += k.vy;
  if (k.x < -20 || k.x > W + 20 || k.y < -20 || k.y > H + 20) { k.dead = true; return; }
  const wall = s.bots.find((b) => blocked(s, b, k));
  if (wall) { // off to the side it came in on, never straight back through the little one
    const side = Math.sign(Math.cos(wall.guard) * (k.y - wall.y) - Math.sin(wall.guard) * (k.x - wall.x)) || 1, a = wall.guard + side * 1.1;
    k.vx = Math.cos(a) * SHOT_SPEED; k.vy = Math.sin(a) * SHOT_SPEED;
    s.events.push({ type: 'clang', id: wall.id, x: k.x, y: k.y });
    return;
  }
  const hit = s.bots.find((b) => b.alive && b.id !== k.from && dist(b, k) < b.r + k.r);
  if (!hit) return;
  k.dead = true;
  if (--hit.hp > 0) { s.events.push({ type: 'hurt', id: hit.id, x: k.x, y: k.y }); return; }
  hit.alive = false;
  s.events.push({ type: 'down', id: hit.id, by: k.from, x: hit.x, y: hit.y, lagged: s.held === hit.id });
}

/** Advance one tick. `held` is the id of the thing being lagged, or null. */
export function step(s, held = null) {
  s.events = [];
  if (s.over) return s;
  s.tick++;
  s.held = held;
  for (const e of everything(s)) {
    if (e.id === held) { e.owed++; s.lagTicks++; continue; }
    const extra = Math.min(CATCH_UP, e.owed);
    e.owed -= extra;
    for (let i = 0; i <= extra; i++) if (e.kind === 'bot' ? e.alive : !e.dead) (e.kind === 'bot' ? stepBot : stepShot)(s, e);
  }
  s.shots = s.shots.filter((k) => !k.dead);
  if (!s.bots[0].alive) s.over = 'lost';
  else if (s.bots.every((b) => !b.team || !b.alive)) s.over = 'won';
  return s;
}
