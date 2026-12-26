import { FIGHTS } from './sim.js';
import { CHANNEL, read, newest, rankOf, placeOf, newDay } from './scores.js';

const SHOWN = 10, SILENT = 3000, PARTY = 6000, COLORS = ['#ffc04d', '#ff4d33', '#fff8e8', '#74e0ff'];
const $ = (id) => document.getElementById(id);
const secs = (n) => `${n.toFixed(2)} s`;
let list = [], seen = newest()?.at, quiet, still;

function make(tag, props = {}, ...children) { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; }
function row(rank, score, className) {
  const cells = score ? [rank, score.name, `${score.saved}/${FIGHTS.length} saved`, secs(score.lag)] : [rank];
  return make('li', { className }, ...cells.map((c) => make('span', {}, c)));
}

/* scores */
function render() {
  list = read();
  const last = newest(), rank = last && rankOf(last, list);
  const rows = Array.from({ length: SHOWN }, (_, i) => row(i + 1, list[i], !list[i] ? 'free' : list[i].at === last?.at ? 'new' : ''));
  if (rank > SHOWN) rows.push(row(placeOf(rank), last, 'new'));
  $('list').replaceChildren(...rows);
  $('empty').hidden = list.length > 0;
  if (rank === 1 && last.saved > 0 && last.at !== seen) { $('party').hidden = false; setTimeout(() => { $('party').hidden = true; }, PARTY); }
  seen = last?.at;
}
addEventListener('storage', render);
for (let i = 0; i < 40; i++) { const bit = make('i'); bit.style.cssText = `left:${i * 2.5}%;background:${COLORS[i % 4]};animation-delay:${(i * 7) % 24 / 10}s`; $('party').append(bit); }

/* live strip */
function showLive(live) {
  $('invite').hidden = !!live; $('live').hidden = !live;
  if (!live) return;
  $('fight').textContent = `Fight ${live.saved + 1} of ${FIGHTS.length}`;
  $('lag').textContent = `${secs(live.lag)} of lag`;
  $('rank').textContent = `Rank ${placeOf(rankOf({ ...live, at: Infinity }, list))}`;
}
new BroadcastChannel(CHANNEL).onmessage = ({ data }) => {
  clearTimeout(quiet);
  if (data) quiet = setTimeout(showLive, SILENT);
  showLive(data);
};

/* new day */
function ask(sure) { $('day').classList.toggle('sure', sure); $('day').textContent = sure ? 'Start an empty list? Click again' : 'New day'; }
addEventListener('pointermove', () => {
  document.body.classList.add('moving'); clearTimeout(still);
  still = setTimeout(() => { document.body.classList.remove('moving'); ask(false); }, 2500);
});
$('day').addEventListener('click', (e) => {
  if (e.detail > 1) return; // a double click is not a confirmation
  if (!$('day').classList.contains('sure')) return ask(true);
  newDay(); ask(false); render();
});

ask(false); render();
await Promise.all(['400 20px "Lilita One"', '900 20px Nunito'].map((f) => document.fonts.load(f)));
document.body.hidden = false;
navigator.serviceWorker?.register('sw.js');
