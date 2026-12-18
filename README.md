# Ember Ledger

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/gunnnntn/card-game-bot4/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/gunnnntn/card-game-bot4/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard)

A two-lane card duel against **The Auditor**, keeper of the burning archive.
Every card you play is a line in the ledger — make yours balance.

![Ember Ledger mid-duel](screenshots/1-cover.jpg)

## How to play

- Both heroes start at **30 HP**. Your **Ember score** (🔥) counts the hero
  damage you have dealt.
- Each round your energy grows (3 → 8). Play **up to 2 cards** into the
  **left** or **right lane**, then press **END TURN**: your cards strike the
  lane opposite them. An empty opposing lane means the hero takes the hit.
- Four suits, twenty unique cards: **Ember ▲**, **Tide ◆**, **Thorn ❦**,
  **Void ☾** — every card shows its cost, ATK and DEF in big numbers.
- Abilities make every hand a decision:
  - **Shield** blocks the first hit; **Pierce** ignores Shield and spills
    excess damage onto the hero.
  - **Surge** banks +1 energy next round. **Drain** heals your hero.
  - **Echo** copies the ATK of your other lane. **Banish** exiles the
    cheapest enemy card on play.
- The Auditor is readable on purpose: it blocks your strongest open lane,
  attacks empty lanes, races you when you are low — and its log line tells
  you *why* it played each card, so you can punish its habits.
- Reduce the Auditor to 0 HP before it closes your book.

**Controls:** mouse (click a card, then a glowing lane), or keyboard —
`1`–`5` pick a card, `Q` / `W` choose the lane, `Enter` ends the turn,
`Esc` deselects, `M` mutes the procedural sound effects.

## Run it

The game is static files with no build step and no network requests:

```sh
cd game
python3 -m http.server 8080
# open http://localhost:8080
```

Screenshot poses (real game state, used for `screenshots/`):
`index.html?shot=title`, `?shot=cover`, `?shot=win`, `?shot=loss`.

## Layout

- `game/index.html` — page shell
- `game/style.css` — dark archive table, bright parchment cards
- `game/src/cards.js` — the 20-card catalogue and deck building
- `game/src/ai.js` — the Auditor's readable decision-making
- `game/src/board.js` — rendering: fighters, lanes, hands, overlays
- `game/src/effects.js` — procedural WebAudio sfx, floaters, confetti
- `game/src/main.js` — game state, turn flow, combat, input
- `main.ts` — copies `game/` + `screenshots/` to the output dir and writes
  `dossier.json` via `vendor/makefun-game.ts`

MIT licensed. All names, art (CSS-drawn) and sounds (procedural) are original.
