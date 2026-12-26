# Task 06: three playable looks, bundled fonts

Read `game.js`, `index.html`, `board.html`, `sw.js` first. Do not touch `sim.js`, `scores.js`, `replay.js`, the tests or the rules. No dependencies, no git commands, no server process left running, no image generation, no image files: everything is drawn in code.

## Why

The robots have character, but the arena is a flat blue sheet. Judges may only watch the video, so a single still frame must be recognisable. The owner will pick one of three looks after playing them, so all three must be complete enough to judge fairly.

## Build

1. **Fonts.** The game must look the same on every PC. `fonts/` holds two open-licensed fonts, unmodified, with their licences: Lilita One and Nunito (variable weight). Load them with `@font-face` from the file, wait for them before the first frame, add them to `sw.js`. No system font may appear in either page.
2. **`?look=1|2|3`** on the game page, default 1. Same rules, layout, sizes and readability in all three. A look changes the arena, colours, robot finish, spinner, HUD and the way lag itself looks. Only `game.js` drawing code should know about it, in one place, so that deleting the two losers later is easy.
   - **Look 1, "Finals night".** The fight is on a real esports stage: dark hall, a lit floor with perspective cues, moving light beams, two rows of crowd silhouettes at the edges that jump when somebody goes down. Lag: the held thing loses its stage light and flickers. Avoid purple and blue neon gradients; use warm stage light with one cold accent.
   - **Look 2, "Desk toys".** The robots are small vinyl toys on somebody's desk mat, seen from above: keyboard edge, mouse cable, a mug, sticker marks, soft directional shadows. Lag: the held toy is pinned by a big fingertip-like spinner sticker and its shadow stays behind.
   - **Look 3, "Hung window".** The fight runs in an old desktop window. Lag looks like a program that stopped answering: the held thing smears copies of itself, blocks tear, the cursor becomes the busy spinner. The desktop around it has icons and a taskbar that shows the time left. Do not copy the look or logos of a real operating system.
3. **Feel, in all looks.** A tiny freeze on a hit, a stronger release when a held thing rushes to catch up, screen shake kept moderate. With `prefers-reduced-motion`, no shake, no flicker, no beams.
4. **Readable first.** Red and white shots, aim lines, the little robot and the numbers must stand out from the background in every look at a glance and in a compressed video. If decoration competes with a shot, remove the decoration.
5. Steady 60 frames per second at 1280x720: draw static scenery once into an offscreen canvas.

## Check

Run all tests. Play each look in a real browser through a won fight, the shield fight, the boss, the replay and the end screen, and compare the frames. Save captures of the three looks side by side in the design archive. Then reply with a short list of what changed, the measured frame time per look, and which look you would pick and why.
