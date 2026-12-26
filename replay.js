// The end of a fight as one robot's own monitor showed it.
import { TPS } from './sim.js';
export const BEFORE = 2 * TPS, AFTER = TPS; // ticks shown before and after the hit
export const KEEP = BEFORE + AFTER + 2;

/** Index of the frame robot `id` sees at frame i: the last one it received while it is held, the real one otherwise. */
export function seenBy(id, tape, i) {
  while (i > 0 && tape[i].held === id && tape[i].bots.some((b) => b.id === id && b.alive)) i--;
  return i;
}

/** Adds the scene to the tape and drops the oldest frame, except the one a robot in a long hold is still looking at. */
export function film(tape, { tick, held, bots, shots }, puffs = []) {
  const copy = (list) => list.map((e) => ({ ...e }));
  tape.push({ tick, held, bots: copy(bots), shots: copy(shots), puffs: copy(puffs) });
  if (tape.length <= KEEP) return;
  const { held: id } = tape[1];
  tape.splice(id === tape[2].held && seenBy(id, tape, 1) === 0 ? 1 : 0, 1);
}
