# Task 02: three steps at the start

Read `game.js` first. Change only `game.js`. Do not touch `sim.js`, the fight seeds or the scoring. No dependencies, no git commands, no server. Reuse the pictures already in `HELP`, `button`, `text` and `spinner`; do not draw new ones.

## Why

A first-time booth visitor must know within seconds that they are the lag and that holding something freezes it. Today the pictures only show when someone opens help.

## Build

1. Starting from the title opens a new `steps` mode instead of the countdown. It shows one `HELP` entry at a time: the picture at twice its size, its line in large text below, and three progress dots.
2. Two buttons: `Skip` on the left and `Next` on the right. On the third step `Next` reads `Start`. `Skip` and `Start` go to the 3-2-1 countdown. `Next` has the focus on every step, so Enter or Space alone walks through.
3. Clicks outside the two buttons do nothing. Neither button may sit under the title's `Press to play` spot, so a double click there cannot skip a step.
4. Each picture's loop starts from its beginning when its step opens.
5. The 90 s clock and the fight do not run during the steps. `Esc` goes back to the title. No input for 30 s goes back to the title and clears everything, like pause and help.
6. `Restart` in the pause menu goes straight to the countdown, without the steps. The `How to play` screen stays as it is.
7. No heading text at the top of the screen. Buttons at least 68 px tall.

## Check

Run `node test.mjs`; it must still pass. Then reply with a short list of what changed.
