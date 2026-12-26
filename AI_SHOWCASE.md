# Giving the losing bot a fair shot

The design constraint was deliberately awkward: every fight had to be lost if the visitor did nothing, yet a visitor with a shaky hand had to be able to win. A perfect computer player could prove the first half of that idea and still leave us with a miserable game.

## Where the tools fit

The first simulation and canvas prototype came from a terminal outside WebStorm. For the next iterations I used WebStorm as the project workspace and its Air integration to run Claude Code against the actual files. The agent implemented most of the code. The feature requests became [short task briefs](docs/tasks) with explicit invariants, tests and limits on which files to edit. The main coding session inspected diffs and ran independent checks in a headed browser. When the Air session hit its usage limit, the final stage cleanup and board styling were applied through WebStorm's integrated terminal.

## One request, two kinds of evidence

The [five-fight brief](docs/tasks/05-five-fights.md) asked for a shield that drops under lag and a three-hit boss. It also set a measurable target: win at least 90% of trials with delayed, imprecise inputs, while losing every hands-off run.

Instead of hand-tuning every route, the agent built a [seed search](find-fights.mjs). A simulated player waits 8–18 ticks after a target change and can miss its center by 20 pixels on each axis. The selection lives in [sim.js](sim.js), not in the input code. There is no special path that grants the player a win.

Run **node test.mjs**. The five selected fights all pass with 200 simulated trials each. Add six more ticks of delay (0.1 seconds) and the opening fight still wins 100% of trials, but the boss drops to 72.5%. That comparison told us more about the difficulty curve than five perfect runs. Real players still need to validate it.

## The part a win rate cannot test

A replay of the real arena alone misses the joke. The [replay brief](docs/tasks/04-what-they-saw.md) asked for the last frame the *other* bot could see. [The tests](replay.test.mjs) cover a hold longer than the normal replay window, the jump back to reality and the memory bound. Browser captures check the second perspective: a color inset continues moving while the main image is frozen.

The last visual decision was human. The creator picked the finals stage out of [three playable versions](docs/tasks/06-three-looks.md). The warm lights made red projectiles harder to read. A light outer rim fixed their separation without changing the hit radius. That distinction between a visual change and a rule change mattered: the exact same fight tests still apply.
