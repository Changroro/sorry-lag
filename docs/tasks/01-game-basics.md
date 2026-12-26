# Task 01: game basics (pause, help, clean reset)

Read `index.html`, `game.js`, `sim.js`, `test.mjs` first. Change only `game.js` and `index.html`. Do not touch `sim.js`, the fight seeds or the scoring. No dependencies, no git commands, no server. Keep the current drawing style and reuse `text`, `drawBot`, `drawShot`, `spinner`, `ink`.

## Why

Hackathon criteria for the event mini game:
- one session ideally under 3 minutes
- simple controls anyone understands with no tutorial, so help must be optional and never block the start
- complete loop: start, play, clear ending or score screen
- resets cleanly between players and stays responsive during long booth use

## Build

1. **Pause.** A round pause button at the top right (move the "s left" text so nothing overlaps), plus `Esc` and `P`. Pausing releases whatever is held, stops the fight and the 90 s clock, and covers the field with an opaque panel so nobody can plan while paused. Menu: Resume, Restart, How to play, Sound on/off, Quit.
2. **Auto pause** when the window loses focus or the tab is hidden during play.
3. **Countdown 3-2-1** before the first fight and after Resume. The fight and the clock are frozen during it. Between fights keep the current short banner.
4. **How to play.** One screen, opened by a `?` button on the title, `H`, or the pause menu. Three small looping animated pictures built from the game's own drawing functions, one short line each:
   - "Hold a bullet to stop it."
   - "Hold an enemy so your shot lands."
   - "Use the least lag to win."
   Closing returns to where it was opened (title or pause menu).
5. **Sound toggle** on the title and in the pause menu, plus `M`. Remember it in localStorage.
6. **Fullscreen** with `F` and a small title button.
7. **Unattended booth.** Pause or help with no input for 30 s goes back to the title. The result screen keeps its 20 s. After any return to the title nothing from the previous player remains (held item, bubbles, puffs, shake, clock, spent lag).
8. **Keyboard menus.** Arrow keys move, Enter or Space selects, with a clearly visible focus. Pointer hover moves the same focus. Playing still needs only the mouse.
9. Any click outside the title buttons still starts the game.

Buttons at least 44 px tall at 1280x720. No heading text at the top of the pause and help screens.

## Check

Run `node test.mjs`; it must still pass. Then reply with a short list of what changed.
