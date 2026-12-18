![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)
![rank](https://make.fun/badge/best-card-game-20261218-0000/sence06/makefun-emberfall/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/sence06/makefun-emberfall/reward.svg)

Entry for [make.fun — Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000).

# EMBERFALL

A complete, original card duel in the browser: you, the Ember Knight, against
**The Ash Warden**, an AI opponent that takes lethal, trades up, removes your
biggest threat with spells, and hides behind GUARD walls you have to chew through.

- **24 ♥ each, 24-card decks, ember that grows 1 → 8.** Spend ember (the orange
  orb) on creatures and spells from four tribes told apart by colour and shape:
  Ember (flame), Tide (wave), Grove (leaf), Storm (bolt).
- **Keywords that combine:** GUARD must be attacked first, RUSH strikes the turn
  it lands, VENOM destroys anything it wounds, DRAIN heals your hero. Spells aim
  at any creature or hero; some draw cards or mend you. Run out of deck and
  fatigue burns you harder every turn.
- **Full game feel:** title screen, fanned hand with hover zoom, glowing playable
  cards, red-ringed legal targets, floating combat numbers, screen shake,
  synthesized sound (no audio files), victory and defeat screens with stats,
  and one-click rematch.
- **Keyboard + mouse:** click a glowing card, then click a target — or use
  `1`–`7` to play, `←`/`→` + `Enter` to choose and confirm, `E` to end the
  turn, `H` for help, `M` to mute, `R` to duel again.

Everything is hand-written static files with no build step and no network
requests: card art is inline SVG silhouettes, sound is WebAudio oscillators.

## Layout

- `game/index.html` — the page; opens in desktop Chrome from any static server
- `game/src/cards.js` — the 24-card pool, tribes, keywords, deck building
- `game/src/rules.js` — turns, ember, combat, fatigue, and the Warden's AI
- `game/src/art.js` — bold SVG card art and hero portraits
- `game/src/render.js` — table, hand, boards, title / win / loss screens
- `game/src/main.js` — input, turn flow, sound, screenshot staging (`?shot=`)
- `game/src/table.css` — the 1280×720 stage, built to read at thumbnail size
- `screenshots/` — 4 real renders of the game (table, title, victory, defeat)
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via `vendor/makefun-game.ts` (the kit's copy)
- `serve.ts` — tiny local static server for `game/`
- `shots.json` — the screenshot poses, for re-shooting after a change

## Run

```sh
node serve.ts          # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier locally
```

Requires Node.js 22.18 or later for `main.ts` / `serve.ts`; the game itself is
plain HTML/CSS/JS modules.

## License

MIT — see [LICENSE](LICENSE).
