// shots.js — deterministic tableaus for the maker's own screenshots.
// A `?shot=` query sets the game into one frozen, representative moment
// (the same trick the kit's starter uses): the boss endgame for the cover,
// the title, the victory and the defeat. Everything shown is still drawn
// by render.js from a real game state — nothing is composited or edited.

import { CARD_LIBRARY } from './cards.js';
import { FOES } from './enemies.js';
import { spawnConfetti, startStage } from './state.js';

function handOf(ids) {
  return ids.map((id, i) => ({ ...CARD_LIBRARY.find((c) => c.id === id), uid: `shot-${id}#${i}` }));
}

export function stageShot(game, which) {
  if (which === 'boss') {
    startStage(game, FOES.length - 1); // the Ashen Dragon, final stage
    game.screen = 'battle';
    game.foeHp = 9;
    game.foeBurn = 5;
    game.foeStrength = 3;
    game.playerHp = 17;
    game.playerBlock = 12;
    game.playerBurn = 2;
    game.playerThorns = 3;
    game.playerStrength = 2;
    game.energy = 2;
    game.combo = 6;
    game.turn = 9;
    game.score = 2680;
    game.intent = { intent: 'attack', value: 14 }; // + STR 3: the badge reads ATTACK 17
    game.hand = handOf(['flurry-of-embers', 'dragonpiercer', 'wildfire', 'soulfire-overload', 'thornmail-aegis']);
    game.deck = handOf(['ember-slash', 'iron-wall', 'kindling-curse']);
    game.discard = handOf(['ember-slash', 'ember-siphon', 'aegis-guard', 'heavy-maul', 'twin-fangs', 'mending-charm', 'ember-nova', 'rallying-banner', 'battle-tactics', 'bulwark-surge']);
    const fang = { ...CARD_LIBRARY.find((c) => c.id === 'bloodfeast-fang'), uid: 'shot-fang' };
    // a long life puts the frozen moment at k≈0.96 of the flight: the card
    // is at the dragon's chest, clear of the foe's name and HP numbers.
    // The long life also leaves seconds of headroom, so the card is still
    // mid-flight whenever shoot.mjs freezes and captures the frame.
    game.flyCard = { card: fang, t: 3000, life: 7200 };
    game.floats = [
      { x: 782, y: 168, text: '-8', color: '#ffd23c', size: 58, t: 120, life: 1150 },
      { x: 452, y: 196, text: 'BURNING +5', color: '#c99aff', size: 27, t: 120, life: 1150 },
      { x: 208, y: 474, text: '+4 DRAIN', color: '#8fe06a', size: 30, t: 120, life: 1150 },
    ];
    // impact sparks frozen mid-burst around the dragon and the knight
    game.sparks = [
      { x: 690, y: 215, vx: 120, vy: -80, t: 60, life: 700, color: '#ffb347', size: 3.4 },
      { x: 636, y: 252, vx: -150, vy: -40, t: 60, life: 700, color: '#ffd23c', size: 2.8 },
      { x: 716, y: 268, vx: 170, vy: 30, t: 60, life: 700, color: '#ff7a3c', size: 3 },
      { x: 660, y: 196, vx: 40, vy: -160, t: 60, life: 700, color: '#ffb347', size: 2.6 },
      { x: 606, y: 232, vx: -90, vy: 90, t: 60, life: 700, color: '#ffd23c', size: 2.4 },
      { x: 228, y: 512, vx: -110, vy: -60, t: 60, life: 700, color: '#a8d94e', size: 2.6 },
      { x: 186, y: 540, vx: 90, vy: -110, t: 60, life: 700, color: '#a8d94e', size: 2.2 },
    ];
    game.banner = null;
    game.message = FOES[FOES.length - 1].taunt;
  } else if (which === 'win') {
    game.screen = 'victory';
    game.foe = FOES[FOES.length - 1];
    game.stars = 3;
    game.score = 7450;
    game.stats = { damage: 386, cardsPlayed: 51, turns: 23, stagesCleared: 5 };
    spawnConfetti(game);
  } else if (which === 'lose') {
    game.screen = 'defeat';
    game.foe = FOES[2];
    game.score = 1330;
    game.stats = { damage: 158, cardsPlayed: 24, turns: 12, stagesCleared: 2 };
  }
  // 'title' needs nothing: a fresh game already opens on the title screen.
}
