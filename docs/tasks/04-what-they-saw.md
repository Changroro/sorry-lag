# Task 04: "What they saw", the replay from the lagged player's screen

Read `sim.js`, `game.js` and `test.mjs` first. No dependencies, no git commands, no server process left running. The fight outcome for a given seed and input must not change.

## Why

This is the signature moment of the game and of the demo video. Everybody has lost a fight to lag. Here the player caused it, and now sees the victim's own monitor: the world freezes, nothing responds, and suddenly they are dead.

## Build

1. While a fight runs, keep the last few seconds of the scene (positions, angles, shots, what was held) in memory. Bounded size; nothing kept after returning to the title.
2. After a won fight, cut to a monitor frame titled by the victim's own window bar (`red_bot_1's screen`, not a page heading). It replays the last 2 to 3 seconds as that enemy's machine showed them:
   - while they were not held, their picture is the normal fight
   - while they were held, their picture stays frozen on the last frame they received, desaturated, with a small `reconnecting` spinner and a ping number climbing fast; other things do not move either
   - when the hit arrives, the picture jumps straight to the truth and a blunt `YOU DIED` appears, with a chat line from the existing `SAY` lists
   - if they were never held in that window, show the real kill without the freeze
3. Keep it honest and readable: the viewer must understand within a second whose screen this is and why it froze. A small inset or a short cut to the player's own spinner holding the victim is allowed if it helps.
4. Total length at most 3.5 s. A click, Enter or Space skips it. The 90 s clock does not run. Pause, blur and the 30 s idle return keep working during it.
5. After the final fight it plays once and then the end screen opens.
6. A lost fight gets no replay, only the current quick retry.

## Check

Add a plain-assert test for the part that decides what the victim's screen shows (frozen while held, jumps after). Run all tests. Watch a full run in a real browser and look at captured frames of the freeze and the jump. Then reply with a short list of what changed.

## Two small fixes in the same change

- `board.js`: a run that saved no fight must not trigger the first place celebration.
- The repository will be judged in English: translate the comments, assertion messages and output of `test.mjs`, `scores.test.mjs` and `find-fights.mjs`, without changing what they check.
