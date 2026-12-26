# Task 03: names and a second-monitor leaderboard

Read `game.js`, `index.html`, `sim.js` first. Do not touch `sim.js`, `test.mjs`, `find-fights.mjs` or the fight seeds. No dependencies, no git commands, no server process left running. Keep the drawing style.

## Why

The event brief calls a local live leaderboard on a second monitor, stored and updated without Wi-Fi, a big plus. Booth setup: one PC, two browser windows, game on one monitor and board on the other.

## Build

1. **`scores.js`**, shared by both pages: read, save, rank. A score is `{ name, saved, lag, at }`; more fights saved first, then least lag. Keep the 100 best. Anything unreadable in storage counts as an empty list. Use a new storage key, because old entries have no name.
2. **Three letters.** The end screen lets the player set a three-letter name with the mouse alone (big up and down arrows per letter) or by typing on the keyboard, then `Save`. The score is already stored with the name `---` when the fight ends, so walking away loses nothing; saving only fills in the name. Start from `AAA`. A short block list of offensive three-letter names saves as `---`. After saving, show the player's row in the list and `Press to play again`. The 20 s idle return stays, counted from the last input.
3. **`board.html` + `board.js`.** DOM and CSS, no canvas needed, same colours and thick outlines as the game. Readable from 3 metres at 1920x1080:
   - top 10: rank, name, fights saved, lag in seconds; the newest score is highlighted, and when it is outside the top 10 it shows as an extra row with its real rank
   - a live strip: while someone plays, the current fight, the lag spent so far and the rank it would have now; when nobody plays, a short invitation to play
   - a new first place gets a short celebration
   - an empty board looks intentional, not broken
   - it catches up on its own if it was opened late, reloaded, or the game window was reloaded
4. **Live link.** Scores through `localStorage` and the `storage` event; live state through `BroadcastChannel`, at most 5 messages per second. If the game window closes or goes silent for 3 s, the strip returns to the invitation.
5. **New day.** On the board page a small `New day` button appears only while the mouse moves. It needs a second click to confirm, and it moves the old list to a dated storage key instead of deleting it.
6. **Open the board** from the game's title screen with `B` and a small round button, in a new window.
7. **No Wi-Fi.** `sw.js`: network first, cache fallback, for the game's own files, so both pages still open offline after one visit. It must never serve an old file while the network works.
8. The booth reset rules from task 01 still hold: nothing of the previous player stays on the title.

## Check

Add `scores.test.mjs` (plain asserts) for ordering, the 100 limit, unreadable storage and the name rules. Run `node test.mjs` and `node scores.test.mjs`. Look at both pages in a real browser. Then reply with a short list of what changed.
