import { W, H, TPS, FIGHTS, SESSION, SHIELD, createFight, step, everything, grab, barrels } from './sim.js';
import { BEFORE, AFTER, film, seenBy } from './replay.js';
import { CHANNEL, NOBODY, LIMIT, save, rename, placeOf, cleanName } from './scores.js';

const RETRY_COST = 1, IDLE = 20, AWAY = 30, SLOW = 24, COUNT = 3, MUTE_KEY = 'sorry-lag-muted';
const SAY = {
  lag: ['lag???', 'I PRESSED IT', 'my ping!!', 'who is downloading', 'hello??', 'not again', 'fix the wifi'],
  hero: ['gg...', 'you had ONE job', 'where was my lag?'],
  down: ['I WAS LAGGING', 'reported.', "doesn't count", 'unplayable', 'sure. SURE.'],
};
const cv = document.getElementById('c');
let g = cv.getContext('2d'); // onto() points it at another canvas for a while
const font = (px) => (px < 44 ? `900 ${px}px Nunito` : `${px}px "Lilita One"`); // only Nunito has digits of equal width, for the running numbers
const ptr = { x: W / 2, y: H / 2, down: false };

let mode = 'title', fight = createFight(FIGHTS[0]), round = 0, spent = 0, clock = SESSION, wait = 0, held = null;
let bubbles = [], puffs = [], shake = 0, freeze = 0, impact = null, banner = '', result = null, t = 0, said = 0;
let count = 0, focus = 0, helpFrom = 'title', lastInput = 0, muted = readMuted(), page = 0, pageAt = 0;
let letters = ['A', 'A', 'A'], slot = 0, sent = null, sentAt = 0;
let tape = [], replay = null; // the filmed end of the fight, and the playback of it: { id, at, line, slow, still }

function readMuted() { try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; } }
const secs = (n) => n.toFixed(2);

/* sound */
let ac;
const wakeSound = () => { ac ??= new AudioContext(); ac.resume(); };
function beep(f0, f1, len, type = 'square', vol = 0.06) {
  if (!ac || muted) return;
  const o = ac.createOscillator(), v = ac.createGain(), n = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + len);
  v.gain.setValueAtTime(vol, n); v.gain.exponentialRampToValueAtTime(0.001, n + len);
  o.connect(v).connect(ac.destination); o.start(); o.stop(n + len);
}

/* flow */
function go(to) { mode = to; focus = to === 'play' || to === 'replay' ? -1 : to === 'steps' ? 1 : 0; }
function reset() {
  fight = createFight(FIGHTS[0]); round = 0; spent = 0; clock = SESSION; wait = 0; count = 0; held = null;
  bubbles = []; puffs = []; shake = 0; freeze = 0; banner = ''; result = null; said = 0;
  letters = ['A', 'A', 'A']; slot = 0; tape = []; replay = null;
}
function toTitle() { reset(); go('title'); }
function openSteps() { reset(); page = -1; nextStep(); }
function nextStep() { if (++page === HELP.length) return start(); go('steps'); pageAt = t; }
function start() { reset(); resume(); }
function resume() { if (replay) return go('replay'); go('play'); count = COUNT; beep(440, 440, 0.1, 'triangle'); }
function pause() { if (mode !== 'play' && mode !== 'replay') return; letGo(); go('pause'); lastInput = performance.now(); }
function openHelp() { pause(); if (mode !== 'title' && mode !== 'pause') return; helpFrom = mode; go('help'); }
function closeHelp() { go(helpFrom); }
function toggleSound() { muted = !muted; beep(440, 880, 0.12, 'triangle'); localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); }
function toggleFull() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); }
function load() { const { n, type } = FIGHTS[round]; fight = createFight(FIGHTS[round]); held = null; bubbles = []; tape = []; wait = type ? INTRO[type][1] : 1.1; banner = `${n} vs 1`; }
function finish() {
  go('name'); wait = 0; held = null; lastInput = performance.now();
  const me = { name: NOBODY, saved: round, lag: +spent.toFixed(2), at: Date.now() };
  const all = save(me), rank = all.indexOf(me) + 1, rows = all.map((score, i) => ({ score, rank: i + 1 }));
  result = { me, rank, of: all.length, top: rank > 5 ? [...rows.slice(0, 4), rows[rank - 1]] : rows.slice(0, 5) };
}
function startReplay() {
  replay = { id: fight.events.find((e) => e.type === 'down').id, at: Math.max(0, tape.length - BEFORE - AFTER), line: SAY.down[said++ % SAY.down.length], slow: SLOW, still: false };
  go('replay');
}
function endReplay() {
  replay = null; tape = [];
  if (result) { go('name'); lastInput = performance.now(); } else { go('play'); load(); }
}
const stuck = (i) => seenBy(replay.id, tape, i) !== i;
const victim = (frame) => frame.bots.find((b) => b.id === replay.id);
function playReplay() {
  const { at } = replay;
  if (stuck(at) && replay.slow > 0 && (replay.still = !replay.still)) { replay.slow--; return; } // a real hold is about half a second, too short to read
  if (++replay.at >= tape.length) return endReplay();
  if (stuck(at + 1) && !stuck(at)) beep(300, 90, 0.18, 'sawtooth');
  if (victim(tape[at]).alive && !victim(tape[at + 1]).alive) beep(180, 40, 0.3, 'sawtooth', 0.1);
}
function turn(i, by) { slot = i; letters[i] = String.fromCharCode(65 + (letters[i].charCodeAt(0) - 65 + by + 26) % 26); beep(520, 620, 0.06, 'triangle'); }
function saveName() { result.me.name = cleanName(letters.join('')); rename(result.me); go('end'); wait = 0; beep(440, 880, 0.2, 'triangle'); }
function typeName(k) {
  focus = 0; // from the keyboard, Enter always saves
  if (/^Key[A-Z]$/.test(k)) { if (slot < 3) letters[slot++] = k[3]; }
  else if (k === 'Backspace' || k === 'ArrowLeft') slot = Math.max(0, slot - 1);
  else if (k === 'ArrowRight') slot = Math.min(3, slot + 1);
  else if (k === 'ArrowUp' || k === 'ArrowDown') turn(Math.min(2, slot), k === 'ArrowUp' ? 1 : -1);
  else if (k === 'Enter' || k === 'NumpadEnter' || k === 'Space') select();
}
function openBoard() { open('board.html', 'sorry-lag-board', 'popup,width=1280,height=720'); }
const link = new BroadcastChannel(CHANNEL);
function tellBoard(now) {
  if (now - sentAt < 250) return;
  const playing = !result && (mode === 'play' || mode === 'replay' || mode === 'pause' || (mode === 'help' && helpFrom === 'pause'));
  const live = playing ? { saved: round, lag: +spent.toFixed(2) } : null;
  if (live || sent) link.postMessage(live);
  sent = live; sentAt = now;
}
function say(b, kind) { const list = SAY[kind]; bubbles = bubbles.filter((x) => x.id !== b.id); bubbles.push({ id: b.id, x: b.x, y: b.y - b.r * 2.8 - 20, text: list[said++ % list.length], life: 1.5 }); }

const under = () => grab(fight, ptr.x, ptr.y);

function place(e) { const r = cv.getBoundingClientRect(); ptr.x = ((e.clientX - r.left) / r.width) * W; ptr.y = ((e.clientY - r.top) / r.height) * H; }

/* menus: x and y are the centre of each button */
const round56 = (x, y, icon, act) => ({ x, y, w: 56, h: 56, icon, act });
const row = (i, label, act) => ({ x: W / 2, y: 168 + i * 96, w: 420, h: 74, label, act });
const MENUS = {
  title: [{ x: W / 2, y: 610, w: 400, h: 80, bare: true, label: () => 'Press to play', act: openSteps }, round56(W - 280, 54, 'board', openBoard), round56(W - 204, 54, 'help', openHelp), round56(W - 128, 54, 'sound', toggleSound), round56(W - 52, 54, 'full', toggleFull)],
  steps: [{ x: 230, y: 610, w: 260, h: 76, label: () => 'Skip', act: start }, { x: W - 230, y: 610, w: 260, h: 76, label: () => (page === HELP.length - 1 ? 'Start' : 'Next'), act: nextStep }],
  play: [{ ...round56(W - 48, 38, 'pause', pause), w: 50, h: 50 }],
  pause: [row(0, () => 'Resume', resume), row(1, () => 'Restart', start), row(2, () => 'How to play', openHelp), row(3, () => (muted ? 'Sound off' : 'Sound on'), toggleSound), row(4, () => 'Quit', toTitle)],
  help: [{ x: W / 2, y: 646, w: 240, h: 68, label: () => 'Back', act: closeHelp }],
  name: [{ x: 975, y: 612, w: 348, h: 80, label: () => 'Save', act: saveName }, ...[0, 1, 2].flatMap((i) => [
    { x: 851 + i * 124, y: 190, w: 100, h: 88, icon: 'up', act: () => turn(i, 1) }, { x: 851 + i * 124, y: 474, w: 100, h: 88, icon: 'down', act: () => turn(i, -1) }])],
  end: [],
  replay: [],
};
function hover() {
  const i = MENUS[mode].findIndex((b) => Math.abs(ptr.x - b.x) <= b.w / 2 && Math.abs(ptr.y - b.y) <= b.h / 2);
  if (i >= 0 || mode === 'play') focus = i; else if (mode === 'title' || mode === 'name') focus = 0;
  return i;
}
function select() {
  if ((mode === 'end' || mode === 'name') && wait <= 0.8) return; // a click left over from the fight or from Save
  if (mode === 'replay') endReplay(); else if (mode === 'end') toTitle(); else MENUS[mode][focus]?.act();
}

addEventListener('pointermove', (e) => { place(e); lastInput = performance.now(); hover(); });
addEventListener('pointerdown', (e) => {
  place(e); ptr.down = true; lastInput = performance.now(); wakeSound();
  if (hover() >= 0 || mode === 'title' || mode === 'end' || mode === 'replay') return select();
  if (mode !== 'play') return;
  const u = under();
  if (u && !fight.over) { held = u.id; beep(300, 90, 0.18, 'sawtooth'); if (u.kind === 'bot') say(u, 'lag'); }
});
addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  lastInput = performance.now(); wakeSound();
  const k = /^[a-z]$/i.test(e.key) ? `Key${e.key.toUpperCase()}` : e.code; // a Korean input mode reports no Latin letter in e.key
  if (/^(Arrow|Space)/.test(k)) e.preventDefault();
  if (mode === 'name') typeName(k);
  else if (k === 'KeyM') toggleSound();
  else if (k === 'KeyF') toggleFull();
  else if (k === 'KeyB' && mode === 'title') openBoard();
  else if (k === 'KeyH') (mode === 'help' ? closeHelp : openHelp)();
  else if (k === 'Escape' || k === 'KeyP') ({ play: pause, replay: pause, pause: resume, help: closeHelp, steps: toTitle })[mode]?.();
  else if (k === 'Enter' || k === 'NumpadEnter' || k === 'Space') select();
  else if (k.startsWith('Arrow') && mode !== 'play' && MENUS[mode].length) { const n = MENUS[mode].length; focus = (focus + (k === 'ArrowUp' || k === 'ArrowLeft' ? n - 1 : 1)) % n; }
});
const letGo = () => {
  ptr.down = false;
  const e = everything(fight).find((x) => x.id === held);
  if (e) { // the longer the hold, the harder it snaps back
    const k = Math.min(1, e.owed / 40); beep(120, 700 + k * 600, 0.12 + k * 0.08); shake = Math.max(shake, 2 + k * 3);
    puffs.push({ x: e.x, y: e.y, r: e.r + 6, wave: 40 + k * 60, life: 0.35, max: 0.35, c: PAPER });
  }
  held = null;
};
addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo); addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) pause(); }); // in fullscreen the browser takes Esc for itself

function update(dt) {
  t += dt; shake *= 0.86; if (freeze > 0) { freeze--; return; }
  for (const b of bubbles) b.life -= dt; bubbles = bubbles.filter((b) => b.life > 0);
  for (const p of puffs) { p.life -= dt; if (p.wave) continue; p.x += p.vx; p.y += p.vy; p.vy += 0.15; } puffs = puffs.filter((p) => p.life > 0);
  if (mode === 'title') { step(fight); events(); if (fight.over && (wait += dt) > 1.2) { wait = 0; fight = createFight({ ...FIGHTS[Math.floor(t) % FIGHTS.length], seed: 1 + Math.floor(t * 60) }); } return; }
  if (mode === 'end' || mode === 'name') { wait += dt; if (performance.now() - lastInput > IDLE * 1000) toTitle(); return; }
  if (mode === 'pause' || mode === 'help' || mode === 'steps') { if (performance.now() - lastInput > AWAY * 1000) toTitle(); return; }
  if (mode === 'replay') return playReplay();
  if (count > 0) { const n = Math.ceil(count); count -= dt; if (Math.ceil(count) < n) beep(n > 1 ? 440 : 880, n > 1 ? 440 : 880, 0.1, 'triangle'); return; }
  clock = Math.max(0, clock - dt);
  if (wait > 0) {
    wait -= dt; if (fight.over === 'won') film(tape, fight, puffs);
    if (wait > 0) return;
    if (fight.over === 'won') { if (++round === FIGHTS.length) finish(); return startReplay(); }
    if (fight.over === 'lost') { if (clock <= 0) return finish(); return load(); }
    banner = '';
  }
  if (clock <= 0) return finish();
  if (held !== null && !everything(fight).some((e) => e.id === held)) held = null;
  if (!tape.length) film(tape, fight);
  const before = fight.lagTicks;
  step(fight, held); spent += (fight.lagTicks - before) / TPS; events(); film(tape, fight, puffs);
  if (fight.over) {
    held = null; wait = fight.over === 'won' ? AFTER / TPS : 1.5; banner = fight.over === 'won' ? 'SAVED!' : `OUCH  +${RETRY_COST}.00 s`;
    if (fight.over === 'lost') spent += RETRY_COST;
    beep(fight.over === 'won' ? 440 : 300, fight.over === 'won' ? 1200 : 60, 0.45, 'triangle', 0.12);
  }
}
function burst({ x, y }, c, n, life) { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, v = 2 + (i % 3); puffs.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, life, c, r: 5 + (i % 4) * 2 }); } }
function hit(e, r, ticks, force) { impact = { x: e.x, y: e.y, r }; freeze = ticks; shake = force; }
function events() {
  for (const e of fight.events) {
    if (e.type === 'shoot') beep(620, 260, 0.08, 'square', 0.03);
    if (e.type === 'clang') { beep(2100, 1500, 0.35, 'triangle', 0.12); beep(3170, 2900, 0.25, 'square', 0.03); burst(e, SUN, 8, 0.4); hit(e, 26, 2, 3); }
    if (e.type === 'hurt') { hit(e, 48, 4, 6); beep(240, 70, 0.22, 'sawtooth', 0.1); burst(e, RED, 10, 0.5); }
    if (e.type === 'down') {
      beep(180, 40, 0.3, 'sawtooth', 0.1);
      const b = fight.bots.find((x) => x.id === e.id); say(b, b.team ? 'down' : 'hero'); hit(e, b.r * 2, 6, 9);
      puffs.push({ x: e.x, y: e.y, r: b.r, wave: 110, life: 1, max: 1, c: PAPER, cheer: true });
      burst(e, b.team ? RED : PAPER, 16, 0.7);
    }
  }
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const noise = (i) => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s); }; // the same scenery on every load
const onto = (ctx, draw) => { const back = g; g = ctx; draw(); g = back; };
function sheet(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; onto(c.getContext('2d'), draw); return c; }
function blend(shade, colors) { colors.forEach((c, i) => shade.addColorStop(i / (colors.length - 1), c)); return shade; }
const ramp = (x0, y0, x1, y1, ...colors) => blend(g.createLinearGradient(x0, y0, x1, y1), colors);
const glow = (x, y, r, ...colors) => blend(g.createRadialGradient(x, y, 0, x, y, r), colors);
const box = (x, y, w, h, fill, r = 0) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const ball = (x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const line = (color, w, ...points) => { g.strokeStyle = color; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); points.forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); };
const disc = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); };
const SPOT = 256, spot = (...colors) => sheet(SPOT, SPOT, () => { g.fillStyle = glow(SPOT / 2, SPOT / 2, SPOT / 2, ...colors); g.fillRect(0, 0, SPOT, SPOT); });
const lay = (img, x, y, w, h) => g.drawImage(img, x - w / 2, y - h / 2, w, h);

const look = {
  INK: '#140d0a', RED: '#ff4d33', SUN: '#ffc04d', PAPER: '#fff8e8', COLD: '#74e0ff', FLOOR: '#443329', VEIL: 'rgba(14,9,7,.6)', BACK: '#0c0806', NUMBER: '#ffc04d', CLOCK: '#fff8e8', rim: 8,
  grain: 2, trail: 0.45, lamps: [150, 450, 830, 1130], clockAt: [W - 92, 38, 26],
  rows: [[54, 12, '#2e1c12', 7], [76, 15, '#0e0806', 3], [703, 17, '#26180f', 5], [722, 22, '#080504', 9]], // the crowd: y, head size, colour, seed
  arena() {
    box(-30, -30, W + 60, H + 60, '#160f0b'); box(-30, -30, W + 60, 114, ramp(0, 0, 0, 84, '#120b08', '#6b3f22'));
    for (const x of this.lamps) { box(x - 17, -30, 34, 38, '#050302', 6); box(x - 12, 5, 24, 5, '#ffe2a8', 2); }
    const at = (x, y) => [W / 2 + x * (1 + (0.263 * (y - 84)) / 606), y]; // the stage gets wider towards the viewer
    const quad = (x0, y0, x1, y1) => { g.beginPath(); for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) g.lineTo(...at(x, y)); g.closePath(); };
    quad(-548, 84, 548, 690); g.fillStyle = glow(W / 2, 350, 740, '#5f4839', '#44342a', '#241a15'); g.fill();
    for (let y = 84, h = 36, j = 0; y < 690; y += h, h *= 1.13, j++) for (let i = -8; i < 8; i++) {
      quad(i * 68.5, y, (i + 1) * 68.5, Math.min(690, y + h)); g.fillStyle = `rgba(255,214,160,${noise(i * 7 + j * 31) * 0.07})`; g.fill(); g.strokeStyle = 'rgba(12,7,4,.3)'; g.lineWidth = 2; g.stroke();
    }
    g.strokeStyle = 'rgba(255,192,77,.3)'; g.lineWidth = 6; g.beginPath(); g.ellipse(W / 2, 372, 150, 104, 0, 0, 7); g.stroke(); line('rgba(255,192,77,.3)', 6, [W / 2, 88], [W / 2, 268]); line('rgba(255,192,77,.3)', 6, [W / 2, 476], [W / 2, 686]);
    g.save(); g.shadowColor = COLD; g.shadowBlur = 22; quad(-548, 84, 548, 690); g.strokeStyle = COLD; g.lineWidth = 3.5; g.stroke(); g.restore();
  },
  room() {
    box(-30, -30, W + 60, H + 60, ramp(0, 0, 0, H, '#0e0907', '#24160e', '#3a2314'));
    for (const x of [240, 1040]) { g.fillStyle = ramp(0, 0, 0, H, 'rgba(255,205,130,.16)', 'rgba(255,205,130,0)'); g.beginPath(); g.moveTo(x - 14, -30); g.lineTo(x + 14, -30); g.lineTo(x + 230, H); g.lineTo(x - 230, H); g.fill(); }
    this.people(700, 17, '#1c110b', 5); this.people(722, 23, '#080504', 9);
  },
  people(y, r, fill, seed, group = null) {
    for (let i = 0, x = -20; x < W + 80; i++, x += r * (2 + noise(i + seed))) {
      if (group !== null && i % 3 !== group) continue;
      ball(x, y, r, fill); box(x - r * 1.35, y + r * 0.85, r * 2.7, 90, fill, r);
      if (noise(i * 3 + seed) > 0.72) for (const f of [-1, 1]) line(fill, r * 0.55, [x + f * r * 1.1, y + r * 1.4], [x + f * r * 1.7, y - r * 1.1]);
    }
  },
  live() {
    this.crowd ??= this.rows.map(([, r, fill, seed]) => [0, 1, 2].map((group) => sheet(W + 60, 120, () => this.people(60, r, fill, seed, group))));
    this.beam ??= sheet(300, 900, () => { for (let i = 1; i <= 5; i++) { g.fillStyle = ramp(0, 0, 0, 800, 'rgba(255,206,130,.075)', 'rgba(255,206,130,.022)', 'rgba(255,206,130,0)'); g.beginPath(); g.moveTo(150 - i * 2, 0); g.lineTo(150 + i * 2, 0); g.lineTo(150 + i * 28, 900); g.lineTo(150 - i * 28, 900); g.fill(); } });
    this.pools ??= [spot('rgba(116,224,255,.34)', 'rgba(116,224,255,.17)', 'rgba(116,224,255,0)'), spot('rgba(255,190,105,.36)', 'rgba(255,190,105,.15)', 'rgba(255,190,105,0)')];
    const joy = calm.matches ? 0 : Math.max(0, ...puffs.map((p) => (p.cheer ? p.life : 0)));
    this.rows.forEach(([y], n) => this.crowd[n].forEach((img, group) => {
      const top = y - 60 - Math.abs(Math.sin(joy * 11 + group * 1.1)) * Math.min(1, joy * 3) * (n < 2 ? 14 : 24), h = n < 2 ? 84 - top : 120; // the back rows end behind the stage
      g.drawImage(img, 0, 0, W + 60, h, -30, top, W + 60, h);
    }));
    g.globalCompositeOperation = 'lighter';
    if (!calm.matches) this.lamps.forEach((x, i) => { g.save(); g.translate(x, 8); g.rotate(Math.sin(t * 0.5 + i * 1.9) * 0.45); g.drawImage(this.beam, -150, 0); g.restore(); });
    for (const b of fight.bots) if (b.alive && (b.id !== held || this.lit())) lay(this.pools[b.team], b.x, b.y + b.r * 0.7, b.r * 6.4, b.r * 3.8);
    g.globalCompositeOperation = 'source-over';
  },
  lit: () => !calm.matches && [0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0][Math.floor(t * 15) % 11] === 1,
  ground(e, k, lagging) {
    if (lagging) { this.dark ??= spot('rgba(5,3,2,.85)', 'rgba(5,3,2,.5)', 'rgba(5,3,2,0)'); lay(this.dark, e.x, e.y + 14 * k, 150 * k, 104 * k); }
    if (e.kind !== 'shot') { g.fillStyle = 'rgba(8,4,2,.55)'; g.beginPath(); g.ellipse(e.x, e.y + 33 * k, 30 * k, 9, 0, 0, 7); g.fill(); }
  },
  finish(small) {
    g.fillStyle = ramp(0, -29, 0, 25, 'rgba(255,255,255,.45)', 'rgba(255,255,255,0)', 'rgba(40,12,20,.12)', 'rgba(40,12,20,.55)'); g.fillRect(-30, -30, 60, 60);
    box(-18, -25, 26, 4, 'rgba(255,255,255,.9)', 2); for (const x of [-21, 21]) ball(x, 16, 2, 'rgba(20,10,8,.55)');
    if (small) { g.strokeStyle = COLD; g.globalAlpha = 0.75; g.lineWidth = 9; g.beginPath(); g.roundRect(-27, -29, 54, 54, 24); g.stroke(); g.globalAlpha = 1; }
  },
  held(e, put, img) { // out of the light, which comes back for a blink now and then
    onto(img.getContext('2d'), () => { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(16,10,12,${this.lit() ? 0 : e.kind === 'shot' ? 0.35 : 0.6})`; g.fillRect(e.x - SIDE / 2, e.y - SIDE / 2, SIDE, SIDE); g.globalCompositeOperation = 'source-over'; });
    put();
  },
  grip: (x, y, R) => spinner(x, y, R, true), pointer: (x, y) => spinner(x, y, 20), dot: disc,
  card(x, y, w, h, r, fill) { box(x, y, w, h, fill, r); ink(); },
  hud() { for (const [x, w] of [[22, 250], [W - 230, 146]]) { box(x, 12, w, 52, 'rgba(12,7,5,.82)', 10); g.strokeStyle = 'rgba(255,192,77,.55)'; g.lineWidth = 2; g.stroke(); } },
};
const { INK, RED, SUN, PAPER, COLD, FLOOR, VEIL } = look;
document.body.style.background = look.BACK;
const painted = {}, backdrop = (name) => g.drawImage((painted[name] ??= sheet(W + 60, H + 60, () => { g.translate(30, 30); look[name](); })), -30, -30); // 30 more on each side for the shake

const SIDE = 342, copy = sheet(SIDE * look.grain, SIDE * look.grain, () => {});
function stamp(e, rushing, draw) {
  const k = look.grain, lagging = e.id === held;
  if (!lagging && !rushing) return draw();
  onto(copy.getContext('2d'), () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, copy.width, copy.height); g.setTransform(k, 0, 0, k, (SIDE / 2 - e.x) * k, (SIDE / 2 - e.y) * k); draw(); });
  const put = (dx = 0, dy = 0) => g.drawImage(copy, e.x - SIDE / 2 + dx, e.y - SIDE / 2 + dy, SIDE, SIDE);
  g.save();
  if (rushing) { const v = Math.hypot(e.vx, e.vy) || 1; for (let i = 5; i > 0; i--) { g.globalAlpha = look.trail * (1 - i / 6); put((-e.vx / v) * i * 15, (-e.vy / v) * i * 15); } g.globalAlpha = 1; }
  if (lagging) look.held(e, put, copy); else put();
  g.restore();
}

/* drawing */
const ink = (w = 5) => { g.strokeStyle = INK; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke(); };
function text(s, x, y, px, fill = PAPER, align = 'center', edge = 8) {
  g.font = font(px); g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (edge) { g.strokeStyle = INK; g.lineWidth = edge; g.strokeText(s, x, y); }
  g.fillStyle = fill; g.fillText(s, x, y);
}
function drawBot(b) {
  const k = b.team === 0 ? 0.86 : (b.r / 30) * 1.12, lagging = b.id === held, rushing = b.owed > 0 && !lagging;
  look.ground(b, k, lagging, rushing); stamp(b, rushing, () => robot(b, k, lagging, rushing));
}
function robot(b, k, lagging, rushing) {
  const small = b.team === 0, boss = b.type === 'boss', walk = lagging ? 0 : Math.sin(fight.tick * 0.35 + b.id) * 5;
  g.save(); g.translate(b.x, b.y); g.scale(k, k);
  if (rushing) { const a = Math.atan2(b.vy, b.vx); g.rotate(a); g.scale(1.2, 0.85); g.rotate(-a); }
  const face = Math.cos(b.ang) < 0 ? -1 : 1;
  g.fillStyle = INK; for (const f of [-1, 1]) { g.beginPath(); g.ellipse(f * 12, 29 + f * walk * 0.5, 9, 6, 0, 0, 7); g.fill(); }
  for (const a of barrels(b)) { g.save(); g.rotate(a); g.fillStyle = SUN; g.beginPath(); g.roundRect(18, -8, boss ? 20 : 28, 16, 5); g.fill(); ink(4.5); g.restore(); }
  if (boss) for (const f of [-1, 1]) { g.fillStyle = PAPER; g.beginPath(); g.moveTo(f * 10, -27); if (f === 1 && b.hp < 3) { g.lineTo(16, -35); g.lineTo(20, -30); g.lineTo(26, -36); } else g.quadraticCurveTo(f * 22, -34, f * 25, -47); g.quadraticCurveTo(f * 35, -32, f * 26, -18); g.closePath(); g.fill(); ink(4); }
  g.fillStyle = small ? PAPER : RED; const body = () => { g.beginPath(); g.roundRect(-27, -29, 54, 54, small ? 24 : 13); };
  body(); g.fill(); g.save(); g.clip(); look.finish(small); g.restore(); body(); ink();
  g.fillStyle = INK; g.beginPath(); g.roundRect(-19 + face * 4, -17, 38, 22, 9); g.fill();
  g.fillStyle = small ? COLD : SUN;
  const blink = Math.sin(fight.tick * 0.05 + b.id * 2) > 0.985 ? 2 : 9;
  if (boss) scars(b.hp);
  if (lagging) { g.font = font(15); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('x   x', face * 4, -6); }
  else for (const f of [-1, 1]) { g.beginPath(); if (boss && b.hp < 2 && f === 1) { const x = 8 + face * 7; g.moveTo(x - 4, -8); g.lineTo(x + 4, 0); g.moveTo(x + 4, -8); g.lineTo(x - 4, 0); g.strokeStyle = PAPER; g.lineWidth = 3; g.stroke(); continue; } g.ellipse(f * 8 + face * 7, -6, 4, blink / 2, 0, 0, 7); g.fill(); }
  if (boss) { // angry brows and teeth
    g.beginPath(); for (const f of [-1, 1]) { g.moveTo(face * 7 + f * 15, -17); g.lineTo(face * 7 + f * 3, -10); } g.strokeStyle = RED; g.lineWidth = 5; g.stroke();
    g.fillStyle = PAPER; g.beginPath(); g.moveTo(face * 4 - 15, 10); for (let i = 0; i < 6; i++) g.lineTo(face * 4 - 12 + i * 5, i % 2 ? 10 : 18); g.lineTo(face * 4 + 15, 10); g.closePath(); g.fill(); ink(2.5);
  }
  const bars = lagging ? 1 : rushing ? 2 : 4;
  for (let i = 0; i < 4; i++) { g.fillStyle = i < bars ? (lagging ? '#c81e0a' : PAPER) : 'rgba(20,32,43,.35)'; g.beginPath(); g.roundRect(-15 + i * 8, -40 - i * 4, 6, 6 + i * 4, 2); g.fill(); ink(2); }
  if (b.type === 'shield') shield(b.guard, lagging, k);
  g.restore();
}
function shield(guard, down, k) { // dropped at the feet while its owner lags
  g.save(); if (down) { g.translate(0, 34); g.scale(1, 0.35); g.globalAlpha = 0.6; } else g.rotate(guard);
  g.beginPath(); if (down) g.arc(0, 0, 30, 0, 7); else g.arc(0, 0, SHIELD / k, -1.15, 1.15);
  g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 17; g.stroke(); g.strokeStyle = down ? '#8fa3b0' : COLD; g.lineWidth = 8; g.stroke(); g.restore();
}
function scars(hp) { // one more on the boss for every hit, on top of the lost horn and eye
  if (hp < 3) { g.beginPath(); g.moveTo(27, -22); g.lineTo(17, -20); g.lineTo(20, -8); g.lineTo(11, -3); ink(3.5); }
  if (hp < 2) { g.beginPath(); g.moveTo(-27, 14); g.lineTo(-17, 10); g.lineTo(-19, 1); g.lineTo(-8, -4); g.lineTo(-10, -14); ink(3.5); }
}
function drawAim(b) {
  if (!b.aim) return;
  g.save(); g.strokeStyle = b.team ? RED : PAPER; g.globalAlpha = b.id === held ? 0.35 : 0.9; g.lineWidth = b.aim < 14 ? 6 : 3; g.setLineDash([16, 14]); g.lineDashOffset = -fight.tick * 2;
  for (const a of barrels(b)) { g.beginPath(); g.moveTo(b.x + Math.cos(a) * (b.r + 25), b.y + Math.sin(a) * (b.r + 25)); g.lineTo(b.x + Math.cos(a) * 1500, b.y + Math.sin(a) * 1500); g.stroke(); } g.restore();
}
function drawShot(k) {
  const lagging = k.id === held, rushing = k.owed > 0 && !lagging;
  look.ground(k, 0.42, lagging, rushing);
  stamp(k, rushing, () => {
    if (!lagging) { const tail = rushing ? 10 : 5; g.strokeStyle = k.team ? RED : PAPER; g.globalAlpha = rushing ? 0.8 : 0.45; g.lineWidth = rushing ? 16 : 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(k.x, k.y); g.lineTo(k.x - k.vx * tail, k.y - k.vy * tail); g.stroke(); g.globalAlpha = 1; }
    if (k.team) ball(k.x, k.y, 15.5, PAPER);
    ball(k.x, k.y, 11, k.team ? RED : PAPER); ink(4.5);
  });
}
function spinner(x, y, R, cross) { // the player: a loading spinner with a face
  const n = 10, head = Math.floor(t * (held !== null ? 22 : 11)) % n;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, age = (head - i + n) % n;
    g.fillStyle = age < 5 ? PAPER : SUN; look.dot(x + Math.cos(a) * R, y + Math.sin(a) * R, R * (0.23 - age * 0.012)); g.fill(); ink(Math.max(2, R * 0.08));
  }
  if (cross) return;
  g.fillStyle = PAPER; look.dot(x, y, R * 0.6); g.fill(); ink(Math.max(2.5, R * 0.09));
  g.fillStyle = INK; for (const f of [-1, 1]) { g.beginPath(); g.ellipse(x + f * R * 0.22, y - R * 0.08, R * 0.08, R * 0.13, 0, 0, 7); g.fill(); }
  g.beginPath(); g.arc(x, y + R * 0.12, R * 0.17, 0.15, Math.PI - 0.15); ink(Math.max(2, R * 0.07));
}
function bubble(b) {
  g.font = font(20); const w = g.measureText(b.text).width + 26, x = Math.max(50, Math.min(W - 50 - w, b.x - w / 2)), y = Math.max(86, b.y);
  g.globalAlpha = Math.min(1, b.life * 3); look.card(x, y, w, 36, 12, PAPER); text(b.text, x + w / 2, y + 19, 20, INK, 'center', 0); g.globalAlpha = 1;
}
const arrow = (x, y, up) => { g.beginPath(); g.moveTo(x - 24, y + up * 13); g.lineTo(x, y - up * 15); g.lineTo(x + 24, y + up * 13); g.closePath(); g.fillStyle = INK; g.fill(); ink(6); };
const ICONS = {
  up: (x, y) => arrow(x, y, 1),
  down: (x, y) => arrow(x, y, -1),
  board: (x, y) => { g.fillStyle = INK; for (const [dx, h] of [[-12, 14], [0, 24], [12, 9]]) { g.beginPath(); g.roundRect(x + dx - 5, y + 12 - h, 10, h, 2); g.fill(); } },
  help: (x, y) => text('?', x, y + 2, 36, INK, 'center', 0),
  pause: (x, y) => { g.fillStyle = INK; for (const f of [-1, 1]) { g.beginPath(); g.roundRect(x + f * 7 - 4, y - 11, 8, 22, 3); g.fill(); } },
  sound: (x, y) => {
    g.fillStyle = INK; g.beginPath(); g.moveTo(x - 15, y - 5); g.lineTo(x - 9, y - 5); g.lineTo(x - 1, y - 12); g.lineTo(x - 1, y + 12); g.lineTo(x - 9, y + 5); g.lineTo(x - 15, y + 5); g.closePath(); g.fill();
    g.beginPath();
    if (muted) { g.moveTo(x + 6, y - 6); g.lineTo(x + 17, y + 6); g.moveTo(x + 17, y - 6); g.lineTo(x + 6, y + 6); }
    else { g.arc(x + 1, y, 8, -0.8, 0.8); g.moveTo(x + 1 + Math.cos(0.8) * 15, y - Math.sin(0.8) * 15); g.arc(x + 1, y, 15, -0.8, 0.8); }
    ink(4);
  },
  full: (x, y) => { g.beginPath(); for (const a of [-1, 1]) for (const b of [-1, 1]) { g.moveTo(x + a * 13, y + b * 5); g.lineTo(x + a * 13, y + b * 13); g.lineTo(x + a * 5, y + b * 13); } ink(4.5); },
};
function button(b, on) {
  if (b.bare) { g.globalAlpha = 0.65 + Math.sin(t * 4) * 0.35; text(b.label(), b.x, b.y, 42, SUN); g.globalAlpha = 1; }
  else { look.card(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, Math.min(28, b.h / 2), on ? SUN : PAPER); if (b.icon) ICONS[b.icon](b.x, b.y); else text(b.label(), b.x, b.y + 2, 34, INK, 'center', 0); }
  if (on) { const grow = b.bare ? 0 : 8; g.beginPath(); g.roundRect(b.x - b.w / 2 - grow, b.y - b.h / 2 - grow, b.w + grow * 2, b.h + grow * 2, (Math.min(28, b.h / 2) + grow)); g.strokeStyle = PAPER; g.lineWidth = 5; g.stroke(); }
}
const buttons = () => MENUS[mode].forEach((b, i) => button(b, i === focus));

/* how to play: each picture is 460 x 164 and loops on p seconds; id -1 is the thing being held */
const part = (p, from, to) => Math.max(0, Math.min(1, (p - from) / (to - from)));
const actor = (team, x, y, id = team) => ({ id, team, x, y, vx: 0, vy: 0, r: 30, ang: team ? Math.PI : 0, owed: 0 });
const bullet = (team, x, y, id = 9) => ({ id, kind: 'shot', team, x, y, vx: team ? -7.5 : 7.5, vy: 0, r: 9, owed: 0 });
const pop = (x, y, p) => { if (p > 0 && p < 1) for (let i = 0; i < 10; i++) { g.fillStyle = RED; g.beginPath(); g.arc(x + Math.cos(i * 0.63) * p * 70, y + Math.sin(i * 0.63) * p * 70, (6 + (i % 3) * 3) * (1 - p) + 1, 0, 7); g.fill(); ink(3 * (1 - p) + 0.5); } };
const cursor = (x, y, r) => (held !== null ? look.grip(x, y, r + 24) : look.pointer(x, y));
const HELP = [
  ['Hold a bullet to stop it.', 3.8, (p) => {
    held = p > 0.8 && p < 2.3 ? -1 : null;
    const x = 345 - part(p, 0, 0.8) * 185 - part(p, 2.3, 2.8) * 220;
    drawBot(actor(1, 400, 104)); drawShot(bullet(1, x, 104, -1)); drawBot(actor(0, 70, 104 - (part(p, 1.1, 1.9) - part(p, 3.1, 3.7)) * 54));
    cursor(held !== null ? x : 160 + part(p, 2.3, 2.8) * 60 - part(p, 3, 3.8) * 60, 104, 9);
  }],
  ['Hold an enemy so your shot lands.', 3.4, (p) => {
    held = p > 0.7 && p < 1.9 ? -1 : null;
    const y = 72 + part(p, 0, 0.7) * 20;
    drawBot(actor(0, 70, 92));
    if (p < 1.9) drawBot(actor(1, 380, y, -1));
    if (p > 0.5 && p < 1.9) drawShot(bullet(0, 116 + part(p, 0.5, 1.9) * 225, 92));
    pop(380, 92, part(p, 1.9, 2.6));
    cursor(held !== null ? 380 : 300 + (part(p, 0, 0.7) - part(p, 2.6, 3.4)) * 80, held !== null ? y : 92, 30);
  }],
  ['Use the least lag to win.', 4.6, (p) => {
    [0.6, 2.4].forEach((lag, i) => {
      const y = 44 + i * 76, done = p > 0.4 + lag;
      held = p > 0.4 && !done ? -1 : null;
      if (p < 0.8 + lag) drawShot(bullet(0, 64 + part(p, 0.4 + lag, 0.8 + lag) * 460, y, -1));
      cursor(64, y, 4);
      text(`${secs(Math.max(0, Math.min(lag, p - 0.4)))} s`, 230, y, 36, done && !i ? SUN : PAPER);
      if (p > 3) text(i ? '2nd' : '1st', 385, y, 36, i ? PAPER : SUN);
    });
  }],
];
/* a new enemy, shown large before its fight: same format as HELP */
const INTRO = {
  shield: ['Hold it. Shield drops.', 2.6, (p) => {
    held = p > 1.2 && p < 2.2 ? -1 : null;
    const x = 80 + part(p, 0.1, 0.7) * 205;
    if (p < 2.2) drawBot({ ...actor(1, 345, 94, -1), type: 'shield', guard: Math.PI });
    if (p < 0.7) drawShot(bullet(0, x, 94)); else if (p < 1.2) drawShot({ ...bullet(0, 285 - part(p, 0.7, 1.2) * 90, 94 - part(p, 0.7, 1.2) * 130), vx: -3.5, vy: -5 });
    if (p > 1.4 && p < 2.2) drawShot(bullet(0, 80 + part(p, 1.4, 2.2) * 230, 94));
    if (p > 0.7 && p < 0.95) text('CLANG!', 210, 36, 26, SUN);
    pop(345, 94, part(p, 2.2, 2.6));
    cursor(held !== null ? 345 : 430 - part(p, 0.8, 1.2) * 85, 94, 30);
  }],
  boss: ['Boss! Hit three times.', 2.6, (p) => {
    const hits = [0.8, 1.5, 2.2].filter((at) => p > at).length, b = { ...actor(1, 330, 98), r: 46, type: 'boss', hp: 3 - hits };
    if (hits < 3) drawBot(b);
    [0.8, 1.5, 2.2].forEach((at) => { if (p > at - 0.5 && p < at) drawShot(bullet(0, 60 + part(p, at - 0.5, at) * 215, 98)); });
    pop(330, 98, part(p, 2.2, 2.6));
    text(`${hits}/3`, 60, 40, 36, SUN);
  }],
};
function show([, loop, picture], x, y, p, k) {
  const grip = held, game = fight; fight = { tick: Math.floor(t * TPS) }; // drawBot walks and blinks on fight.tick, and the real fight is frozen
  g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); g.roundRect(0, 0, 460, 164, 20); g.fillStyle = FLOOR; g.fill(); g.save(); g.clip(); picture(p % loop); g.restore();
  g.beginPath(); g.roundRect(0, 0, 460, 164, 20); ink(6); g.restore();
  fight = game; held = grip;
}
function help() { HELP.forEach((h, i) => { const y = 34 + i * 188; show(h, 56, y, t, 1); text(h[0], 556, y + 84, 36, PAPER, 'left'); }); }
function steps() {
  show(HELP[page], W / 2 - 460, 36, t - pageAt, 2); text(HELP[page][0], W / 2, 434, 56);
  HELP.forEach((_, i) => { look.dot(W / 2 - 40 + i * 40, 512, 12); g.fillStyle = i <= page ? SUN : 'rgba(255,253,246,.3)'; g.fill(); ink(4); });
}
function star({ x, y, r }) { g.fillStyle = PAPER; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + 0.2; g.lineTo(x + Math.cos(a) * r * (i % 2 ? 0.55 : 1), y + Math.sin(a) * r * (i % 2 ? 0.55 : 1)); } g.closePath(); g.fill(); ink(6); }
function scene() {
  backdrop('arena'); look.live();
  g.save(); fight.bots.filter((b) => b.alive).forEach(drawAim); fight.shots.forEach(drawShot); g.restore();
  fight.bots.filter((b) => b.alive).sort((a, b) => a.y - b.y).forEach(drawBot);
  for (const p of puffs) {
    if (!p.wave) { g.fillStyle = p.c; look.dot(p.x, p.y, p.r * p.life * 1.4); g.fill(); ink(p.life * 4); continue; }
    const q = (p.max - p.life) / 0.35; if (q >= 1) continue;
    g.globalAlpha = 1 - q; g.strokeStyle = p.c; g.lineWidth = 2 + 12 * (1 - q); g.beginPath(); g.arc(p.x, p.y, p.r + p.wave * (1 - (1 - q) ** 2), 0, 7); g.stroke(); g.globalAlpha = 1;
  }
}

/* what they saw */
function filmed(frame) { // scene() draws these globals, so lend it the filmed ones
  const real = [fight, puffs, held, t];
  fight = frame; puffs = frame.puffs; held = frame.held; t = frame.tick / TPS;
  scene();
  [fight, puffs, held, t] = real;
}
function monitor() {
  const now = tape[replay.at], seen = tape[seenBy(replay.id, tape, replay.at)], me = victim(seen), name = `red_bot_${replay.id}`;
  backdrop('room'); look.card(W / 2 - 130, 640, 260, 62, 14, PAPER); look.card(114, 14, 1052, 654, 24, PAPER);
  text(`${name}'s screen`, 136, 46, 30, INK, 'left', 0);
  [COLD, SUN, RED].forEach((c, i) => { g.fillStyle = c; look.dot(1070 + i * 34, 45, 11); g.fill(); ink(4); });
  g.save(); g.translate(128, 76); g.scale(0.8, 0.8); g.beginPath(); g.rect(0, 0, W, H); g.save(); g.clip();
  filmed(seen);
  if (me.alive) text(name, me.x, Math.max(30, me.y - me.r * 2.8), 26);
  if (stuck(replay.at)) {
    g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    g.fillStyle = INK; g.beginPath(); g.roundRect(W / 2 - 230, 26, 460, 84, 20); g.fill();
    spinner(W / 2 - 182, 68, 22); text('reconnecting', W / 2 - 138, 70, 28, PAPER, 'left', 0);
    text(`${40 + Math.round(((now.tick - seen.tick) / TPS) * 1000)} ms`, W / 2 + 206, 70, 32, RED, 'right', 0);
  } else if (!me.alive) {
    g.globalAlpha = 0.55; g.fillStyle = VEIL; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    text('YOU DIED', W / 2, me.y < H / 2 ? 520 : 210, 170, RED, 'center', 26); text(`${name}: ${replay.line}`, 36, H - 44, 34, PAPER, 'left');
  }
  g.restore(); g.beginPath(); g.rect(0, 0, W, H); ink(6); g.restore();
  if (stuck(replay.at)) cause(now, me.x > W / 2 && me.y > H / 2 ? 20 : W - 400);
}
function cause(now, x) { // the real fight at that moment, with the player on top of the victim
  const b = victim(now), w = 380, h = 230;
  g.save(); g.translate(x, H - h - 20); g.beginPath(); g.roundRect(0, 0, w, h, 20); g.save(); g.clip();
  g.translate(w / 2, h / 2 + 14); g.scale(0.7, 0.7); g.translate(-b.x, -b.y); filmed(now); look.grip(b.x, b.y, b.r + 24);
  g.restore(); g.beginPath(); g.roundRect(0, 0, w, h, 20); g.strokeStyle = SUN; g.lineWidth = 8; g.stroke();
  text('You', 22, 30, 32, SUN, 'left'); g.restore();
}
function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0); if (mode === 'replay') return monitor();
  g.save(); if (!calm.matches) g.translate(Math.sin(t * 90) * shake, Math.cos(t * 70) * shake);
  scene(); if (freeze > 0) star(impact); bubbles.forEach(bubble); g.restore();
  if (mode === 'play') {
    look.hud(); text(`${secs(spent)} s of lag`, 40, 38, 34, look.NUMBER, 'left', look.rim); const [x, y, px] = look.clockAt; text(`${Math.ceil(clock)} s left`, x, y, px, look.CLOCK, 'right', look.rim);
    for (let i = 0; i < FIGHTS.length; i++) { look.dot(W / 2 + (i - (FIGHTS.length - 1) / 2) * 40, 38, 12); g.fillStyle = i < round ? SUN : 'rgba(20,32,43,.3)'; g.fill(); ink(4); }
    if (count > 0) text(Math.ceil(count), W / 2, H / 2, 200, SUN, 'center', 24);
    else if (banner && wait > 0 && !fight.over && INTRO[FIGHTS[round].type]) {
      const intro = INTRO[FIGHTS[round].type]; g.fillStyle = VEIL; g.fillRect(0, 76, W, H - 76);
      show(intro, W / 2 - 460, 130, intro[1] - wait, 2); text(intro[0], W / 2, 550, 76, SUN, 'center', 16);
    } else if (banner) text(banner, W / 2, H / 2, 92, fight.over === 'lost' ? RED : PAPER, 'center', 18);
    const u = held !== null ? everything(fight).find((e) => e.id === held) : under();
    if (u) (held !== null ? look.grip : spinner)(u.x, u.y, u.r + 24, true); if (held === null) look.pointer(ptr.x, ptr.y);
    buttons();
  } else if (mode === 'title') {
    g.fillStyle = VEIL; g.fillRect(0, 0, W, H);
    spinner(W / 2, 170, 78); text('SORRY, LAG!', W / 2, 335, 118, SUN, 'center', 22);
    text('You are the lag. Save the little robot.', W / 2, 435, 38); text('Hold on anything to freeze it.', W / 2, 490, 38);
    look.pointer(ptr.x, ptr.y); buttons();
  } else if (mode === 'pause' || mode === 'help' || mode === 'steps') {
    backdrop('room'); if (mode === 'help') help(); if (mode === 'steps') steps(); look.pointer(ptr.x, ptr.y); buttons();
  } else {
    g.fillStyle = VEIL; g.fillRect(0, 0, W, H);
    text(result.me.saved === FIGHTS.length ? 'You saved every fight with' : `You saved ${result.me.saved} of ${FIGHTS.length} fights with`, 70, 170, 32, PAPER, 'left');
    text(`${secs(result.me.lag)} s`, 66, 285, 150, SUN, 'left', 22); text('of lag', 70, 400, 46, PAPER, 'left');
    text(result.rank > LIMIT ? `Rank ${placeOf(result.rank)}` : `Rank ${result.rank} of ${placeOf(result.of)}`, 70, 500, 36, PAPER, 'left'); text('Least lag wins.', 70, 552, 28, PAPER, 'left');
    if (mode === 'name') {
      text('Your name', 975, 96, 36);
      letters.forEach((c, i) => { const x = 851 + i * 124; look.card(x - 50, 262, 100, 140, 18, i === slot ? SUN : PAPER); text(c, x, 336, 92, INK, 'center', 0); });
      look.pointer(ptr.x, ptr.y); return buttons();
    }
    result.top.forEach(({ score, rank }, i) => {
      const y = 180 + i * 78; look.card(700, y - 32, 540, 64, 16, score === result.me ? SUN : PAPER);
      text(placeOf(rank), 724, y + 2, 28, INK, 'left', 0); text(score.name, 808, y + 2, 32, INK, 'left', 0); text(`${score.saved}/${FIGHTS.length} saved`, 910, y + 2, 26, INK, 'left', 0); text(`${secs(score.lag)} s`, 1216, y + 2, 32, INK, 'right', 0);
    });
    if (wait > 0.8) text('Press to play again', 970, 625, 32, SUN); look.pointer(ptr.x, ptr.y);
  }
}

await Promise.all(['400 44px "Lilita One"', '900 20px Nunito'].map((f) => document.fonts.load(f)));
let last = performance.now(), acc = 0;
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000); last = now;
  while (acc >= 1 / TPS) { update(1 / TPS); acc -= 1 / TPS; }
  draw(); tellBoard(now); requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
navigator.serviceWorker?.register('sw.js');
