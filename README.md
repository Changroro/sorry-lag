# Sorry, Lag!

**You are the lag. Save the little robot.**

A red bot is about to dodge. Hold it for half a second. The little robot's shot lands, the crowd jumps, and you get to see the exact moment the other bot's screen stopped responding.

An independent entry for the Event Mini Game category of Sky's the Limit 2026. One player, one pointer, five fights. No account, game server or real network disruption.

## Play locally

From the project root, with Python 3 installed:

~~~sh
python3 -m http.server 8000 --bind 127.0.0.1
~~~

Open [the game](http://127.0.0.1:8000/) in a recent desktop browser. No build or package installation. Serve the files over HTTP rather than double-clicking the HTML file.

## Play a round

Press to play. The three animated tips are skippable. Hold **one robot or projectile** to freeze it. Release and it catches up. You can stall an enemy dodge, stop an incoming round or accidentally freeze your own side. A shield drops only while its owner lags. The final boss needs three hits.

You have **120 seconds of match time**. Replays and the countdown don't spend it. A loss retries the fight and adds one second to your lag score. Save more fights to rank higher; break ties with less lag, then the earlier score. Enter three letters and save. A click after the result takes you back to the title.

| Input | Action |
| --- | --- |
| Mouse or touch | Hold to delay, release to catch up |
| Click, Enter or Space | Skip a replay |
| Esc or P | Pause or resume during a fight or replay |
| H / M / F | Help, sound, fullscreen |
| B on the title screen | Open the spectator board |

## Run a booth without Wi-Fi

1. Use one computer with extended displays. Open the game, press B and move [the board](http://127.0.0.1:8000/board.html) to the second display. Keep both windows in the same browser profile and on the same origin. Return focus to the game.
2. Keep the local server running for the simplest setup. For cached use on localhost or HTTPS, let both pages load, then disconnect and reload both before the event. Fonts, drawings and sound effects need no third-party requests.
3. The board updates during play using BroadcastChannel. It shows the top ten and the latest result if it falls below them. Scores stay in this browser's local storage, not on a global service. Allow storage and pop-ups. Clearing site data erases the board.
4. Move the pointer over the board and confirm **New day** twice to archive the current list locally and start fresh. The name and result screens return to the title after 20 idle seconds; pause, tips and help return after 30.

## How it works

[The simulation](sim.js) runs at 60 ticks per second. Each object keeps its own missed ticks. On release it can spend two extra ticks per step, so the danger you just stopped can come back fast. Every player starts with the same fights.

[The replay](replay.js) keeps a bounded window of states, including the last frame the defeated bot received. When its screen freezes, the inset still shows what you did. This is a local simulation of latency, not measured ping.

## Verify the fights

With a current Node.js installation:

~~~sh
node test.mjs
node replay.test.mjs
node scores.test.mjs
~~~

[The fight search](find-fights.mjs) compares doing nothing with simulated pointer strategies. The tests check the shield, boss, retry budget, replay and leaderboard. Simulated reactions are not human playtest results.

## Development and licenses

Built with JavaScript, Canvas 2D, Web Audio and a service worker. [How WebStorm and Air were used](AI_SHOWCASE.md) includes the original task briefs and test evidence.

Code: [MIT](LICENSE). Unmodified bundled fonts: [Lilita One](fonts/LilitaOne-OFL.txt) and [Nunito](fonts/Nunito-OFL.txt), each under the SIL Open Font License 1.1.
