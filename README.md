# emberfall-card-duels

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/h358316896-ai/emberfall-card-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/h358316896-ai/emberfall-card-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Emberfall Duels** — a hand-drawn, turn-based card battler that runs entirely
in the browser. You are the Ember Knight: climb three stages against foes who
telegraph every move, and fell the Ashen Dragon.

- **18 original cards** — attacks, guards, heals and curses with big readable
  numbers: Ember Slash, Heavy Maul, Twin Fangs, Ember Nova, Aegis Guard,
  Iron Wall, Riposte (damage scales with your Block), Phoenix Heart and more.
- **New arts in the deck** — Flurry of Embers (three cuts that feed the
  combo), Dragonpiercer (Pierce: ignores Block), Bloodfeast Fang (Drain:
  heal back half of what lands), Wildfire (5 Burning), Battle Tactics
  (draw 3) and Bulwark Surge (Block that refills your hand).
- **Readable opponents** — every foe shows its next move (ATTACK 16, BLOCK 12,
  IGNITE 3…) so each hand is a decision: block the big hit, race it, or burn
  the foe down first.
- **Systems that combine** — 3 energy a turn, a combo counter that sharpens
  your blades at x4, Burning that ticks every turn, live status pills
  (BURN x5 · BLOCK 12 · STR +3) under each HP bar, draw and discard piles,
  and a three-stage climb (Bramble Imp → Cinder Knight → Ashen Dragon).
- **Feel** — cards fly to the foe, damage numbers burst, the screen shakes on
  heavy hits, and every sound is synthesised live with WebAudio. No assets,
  no network: every pixel is drawn by the game's own canvas code.

Play it: serve `game/` with any static file server (or run `node main.ts`
after copying) and open `game/index.html` in a desktop browser. Click a card
or press 1–5 to play it, E ends the turn.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in dossier
python3 -m http.server -d game 8080                    # then open http://localhost:8080
```

Source layout: `game/src/cards.js` (the deck), `enemies.js` (foes and their
telegraphed intents), `state.js` (the battle engine), `render.js` (all of
the drawing), `audio.js` (synthesised sounds), `shots.js` (screenshot
tableaus), `main.js` (input and the frame loop).

---

<sub>Entered on [make.fun](https://make.fun/?ref=gjmebm9x&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
