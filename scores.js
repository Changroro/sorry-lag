// Shared by the game and the board. A score is { name, saved, lag, at }, and `at` doubles as its id.
export const LIMIT = 100, NOBODY = '---', CHANNEL = 'sorry-lag-live';
const KEY = 'sorry-lag-board-5', LAST = 'sorry-lag-newest-5'; // 5 fights: scores of the three-fight version stay under the old keys. LAST keeps the newest score visible even when it misses the best 100
const BLOCKED = 'ASS COK CUM CUN DIC DIK FAG FCK FUC FUK HOE JAP JIZ KKK KYS NAZ NIG PIS SEX SLT TIT'.split(' ');

const order = (a, b) => b.saved - a.saved || a.lag - b.lag || a.at - b.at;
const valid = (s) => /^([A-Z]{3}|---)$/.test(s?.name) && Number.isInteger(s.saved) && Number.isFinite(s.lag) && Number.isFinite(s.at);
function load(key) { try { return [JSON.parse(localStorage.getItem(key))].flat().filter(valid); } catch { return []; } }

export const read = () => load(KEY).sort(order).slice(0, LIMIT);
export const newest = () => load(LAST)[0];
export const rankOf = (score, list) => 1 + list.filter((s) => s.at !== score.at && order(s, score) < 0).length;
export const placeOf = (rank) => (rank > LIMIT ? `${LIMIT}+` : `${rank}`); // ranks below the kept list are not known exactly
export const cleanName = (name) => (/^[A-Z]{3}$/.test(name) && !BLOCKED.includes(name) ? name : NOBODY);

/** Stores the score and returns the full ranking, including the score when it misses the kept list. */
export function save(score) {
  const all = [...read().filter((s) => s.at !== score.at), score].sort(order);
  localStorage.setItem(LAST, JSON.stringify(score));
  localStorage.setItem(KEY, JSON.stringify(all.slice(0, LIMIT)));
  return all;
}
/** Fills in the name of a stored score. After a new day has started the score is gone and stays gone. */
export function rename(score) { if (newest()?.at === score.at) save(score); }

export function newDay() {
  const old = localStorage.getItem(KEY);
  if (old) localStorage.setItem(`${KEY} ${new Date().toLocaleString('sv')}`, old); // sv gives local "2026-12-24 18:30:00"
  localStorage.removeItem(KEY); localStorage.removeItem(LAST);
}
