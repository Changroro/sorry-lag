# Task 05: five fights with a shield and a boss

Read `sim.js`, `find-fights.mjs`, `test.mjs` and `game.js` first. No dependencies, no git commands, no server process left running. Keep the fight deterministic: same seed and same input, same result.

## Why

Three fights end in about 30 s for a good player and never add a new idea. Five fights with two new enemies keep the queue watching, and one session still stays under 3 minutes.

## Build

1. **Shield bot.** Its shield faces the little robot and bounces shots away with a clear clang. While it is lagging, the shield is down. So the rule the player already knows (hold an enemy so your shot lands) becomes necessary instead of helpful.
2. **Boss.** One big robot, three hits to beat, fires a fan of three shots. Each hit is visible on its body. It must look bigger and scarier in the existing drawing style.
3. **Order:** 1 enemy, 2 enemies, shield bot, 3 enemies, boss. Session limit 120 s. Every place that says or assumes three fights or 90 s follows from the fight list and the constant, including the leaderboard page.
4. **Teach by showing.** The banner before the shield fight and the boss fight shows the new enemy large with at most four words. No extra help screens.
5. **Choosing fights.** Extend the human model in `find-fights.mjs` (hand tremor included) so it can play both new enemies, and pick seeds that are lost without help and won by the model in at least 90 % of trials. Early fights should be easier than late ones. A losing player must be able to retry within the 120 s.
6. Old leaderboard scores from the three-fight version must not mix with new ones.

## Check

Extend `test.mjs`: shield blocks when not held and drops when held, the boss needs three hits, every chosen fight is lost without help and reaches the win rate, results repeat exactly. Run all tests, then play a full run in a real browser. Reply with a short list of what changed, including the measured win rate and lag per fight.
