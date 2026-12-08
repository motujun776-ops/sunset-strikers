# sunset-strikers

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/motujun776-ops/sunset-strikers/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/motujun776-ops/sunset-strikers/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Sunset Strikers** is a 5-a-side arcade soccer game that plays offline in a desktop browser from its own static files. You are the orange Sunset Strikers, taking on the blue Azure Waves in a two-minute match under the floodlights at sunset: kick off, dribble, shoot, and outscore the Waves before the clock runs out.

## How to play

- **WASD / arrow keys** — move the ringed player (control auto-switches to the teammate nearest the ball)
- **SPACE** — shoot at goal (aims with your movement)
- **SHIFT** — sprint
- **Click the pitch** — run the controlled player there
- **P / Esc** — pause · **R** — restart · **M** — mute

The AI runs your four teammates (goalkeeper, two defenders, midfielder) and the whole Azure Waves side: keepers guard the line and rush out, defenders hold shape, forwards chase the ball and shoot in range. Goals trigger a confetti celebration and a fresh kick-off; the match ends at full time with the result, shots and saves, and a rematch on **R**. Best result is kept in the browser. Sounds (kick, whistle, goal cheer) are synthesised with WebAudio — no audio files, no network requests.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly — the game is plain static files (`game/`, ES modules, no libraries).

---

<sub>Entered on [make.fun](https://make.fun/?ref={referral_code}&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
