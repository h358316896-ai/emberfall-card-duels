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
    startStage(game, 2); // the Ashen Dragon
    game.screen = 'battle';
    game.foeHp = 9;
    game.foeBurn = 5;
    game.foeStrength = 3;
    game.playerHp = 17;
    game.playerBlock = 12;
    game.playerBurn = 2;
    game.energy = 2;
    game.combo = 6;
    game.turn = 7;
    game.score = 1240;
    game.intent = { intent: 'attack', value: 16 }; // + STR 3: the badge reads ATTACK 19
    game.hand = handOf(['flurry-of-embers', 'dragonpiercer', 'aegis-guard', 'wildfire', 'riposte']);
    game.deck = handOf(['ember-slash', 'iron-wall', 'kindling-curse']);
    game.discard = handOf(['ember-slash', 'ember-siphon', 'aegis-guard', 'heavy-maul', 'twin-fangs', 'mending-charm', 'ember-nova']);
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
    game.banner = null;
    game.message = FOES[2].taunt;
  } else if (which === 'win') {
    game.screen = 'victory';
    game.foe = FOES[2];
    game.stars = 3;
    game.score = 2560;
    game.stats = { damage: 214, cardsPlayed: 27, turns: 11, stagesCleared: 3 };
    spawnConfetti(game);
  } else if (which === 'lose') {
    game.screen = 'defeat';
    game.foe = FOES[1];
    game.score = 640;
    game.stats = { damage: 74, cardsPlayed: 12, turns: 7, stagesCleared: 1 };
  }
  // 'title' needs nothing: a fresh game already opens on the title screen.
}
