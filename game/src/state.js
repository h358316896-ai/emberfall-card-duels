// state.js — the Emberfall battle engine: turns, energy, combo, burning,
// block, thorns, strength, enemy intents and the win/lose flow across the
// five-stage climb.
// It owns no drawing (render.js reads the state) and no sound files
// (audio.js is called for each event). All randomness flows through one
// seeded generator so a run — and a staged screenshot — is reproducible.

import { buildStarterDeck } from './cards.js';
import { FOES, chooseIntent } from './enemies.js';
import { sfx } from './audio.js';

export const PLAYER_MAX_HP = 60;
export const ENERGY_PER_TURN = 3;
export const HAND_SIZE = 5;
export const FOE_ANCHOR = { x: 660, y: 235 };
export const PLAYER_ANCHOR = { x: 205, y: 545 };

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGame(seed = 20261218) {
  return {
    screen: 'title',
    rand: mulberry32(seed),
    time: 0,
    stageIndex: 0,
    foe: null, foeHp: 0, foeBlock: 0, foeBurn: 0, foeStrength: 0, intent: null,
    playerHp: PLAYER_MAX_HP, playerBlock: 0, playerBurn: 0,
    playerThorns: 0, playerStrength: 0,
    energy: ENERGY_PER_TURN, combo: 0, turn: 1,
    deck: [], hand: [], discard: [],
    score: 0, stars: 0, foeFlash: 0,
    stats: { damage: 0, cardsPlayed: 0, turns: 0, stagesCleared: 0 },
    floats: [], sparks: [], flyCard: null, confetti: [], shake: 0,
    banner: null, pending: [], hoverUid: null, message: '',
  };
}

function shuffle(list, rand) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function floatText(game, anchor, text, color, size = 40) {
  game.floats.push({
    x: anchor.x + (game.rand() - 0.5) * 60, y: anchor.y - 30,
    text, color, size, t: 0, life: 1150,
  });
}

export function startRun(game) {
  game.screen = 'battle';
  game.playerHp = PLAYER_MAX_HP;
  game.playerBlock = 0; game.playerBurn = 0;
  game.playerThorns = 0; game.playerStrength = 0;
  game.score = 0;
  game.stats = { damage: 0, cardsPlayed: 0, turns: 0, stagesCleared: 0 };
  game.deck = shuffle(buildStarterDeck(), game.rand);
  game.hand = []; game.discard = [];
  startStage(game, 0);
}

export function startStage(game, index) {
  game.stageIndex = index;
  game.foe = FOES[index];
  game.foeHp = game.foe.maxHp;
  game.foeBlock = 0; game.foeBurn = 0; game.foeStrength = 0;
  game.playerThorns = 0; // the ward does not carry across the gate
  game.turn = 1;
  game.message = game.foe.taunt;
  game.intent = chooseIntent(game.foe, game.rand);
  startPlayerTurn(game, true);
}

function drawCards(game, count) {
  for (let i = 0; i < count; i++) {
    if (game.deck.length === 0) {
      game.deck = shuffle(game.discard, game.rand);
      game.discard = [];
    }
    if (game.deck.length === 0) return;
    game.hand.push(game.deck.pop());
  }
  sfx.draw();
}

export function startPlayerTurn(game, first = false) {
  game.energy = ENERGY_PER_TURN;
  game.combo = 0;
  game.stats.turns += 1;
  // Burning bites its owner at the start of their own turn, then fades by 1.
  if (game.playerBurn > 0) {
    game.playerHp -= game.playerBurn;
    floatText(game, PLAYER_ANCHOR, `-${game.playerBurn} BURN`, '#c99aff', 30);
    game.playerBurn -= 1;
    sfx.burn();
  }
  if (!first) { game.playerBlock = 0; game.playerThorns = 0; } // wards last one round
  drawCards(game, Math.max(0, HAND_SIZE - game.hand.length));
  game.banner = { text: 'YOUR TURN', t: 0, life: 900 };
  sfx.turn();
  checkDefeat(game);
}

export function canPlay(game, card) {
  return game.screen === 'battle' && !game.flyCard && card.cost <= game.energy;
}

export function playCard(game, uid) {
  const at = game.hand.findIndex((c) => c.uid === uid);
  if (at < 0) return false;
  const card = game.hand[at];
  if (!canPlay(game, card)) return false;
  game.hand.splice(at, 1);
  game.discard.push(card);
  game.energy -= card.cost;
  game.combo += 1;
  game.stats.cardsPlayed += 1;
  game.flyCard = { card, t: 0, life: 380 };
  sfx.play();
  game.pending.push({ delay: 200, run: () => resolveCard(game, card) });
  return true;
}

// A burst of impact sparks at a point — pure decoration for render.js,
// but it leaves a visible trace in a frozen screenshot of a landed hit.
export function spawnSparks(game, x, y, count = 9, color = '#ffb347') {
  for (let i = 0; i < count; i++) {
    const a = game.rand() * Math.PI * 2;
    const sp = 60 + game.rand() * 190;
    game.sparks.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      t: 0, life: 380 + game.rand() * 320, color, size: 2 + game.rand() * 2.5,
    });
  }
}

// One hit against the foe. The Banner's Strength sharpens every hit. A
// piercing hit skips Block entirely; either way the damage that actually
// lands is returned, so Drain can feed on it. A thorned foe (the Golem)
// answers every landed hit with damage back at the player.
function strikeFoe(game, amount, pierce = false) {
  const total = amount + game.playerStrength;
  const blocked = pierce ? 0 : Math.min(game.foeBlock, total);
  game.foeBlock -= blocked;
  const through = total - blocked;
  game.foeHp -= through;
  game.stats.damage += through;
  game.score += through * 10;
  if (blocked > 0) floatText(game, FOE_ANCHOR, `BLOCKED ${blocked}`, '#5db4ff', 26);
  if (through > 0) {
    floatText(game, FOE_ANCHOR, `-${through}`, through >= 12 ? '#ffd23c' : '#ff8a5c', through >= 12 ? 54 : 42);
    game.shake = through >= 12 ? 320 : 160;
    game.foeFlash = 170;
    spawnSparks(game, FOE_ANCHOR.x, FOE_ANCHOR.y, through >= 12 ? 14 : 8);
    if (game.foe.thorns) {
      game.playerHp -= game.foe.thorns;
      floatText(game, PLAYER_ANCHOR, `THORNS -${game.foe.thorns}`, '#a8d94e', 26);
      spawnSparks(game, PLAYER_ANCHOR.x, PLAYER_ANCHOR.y, 5, '#a8d94e');
    }
  }
  sfx.hit(through >= 12);
  return through;
}

function resolveCard(game, card) {
  switch (card.kind) {
    case 'attack': {
      const hits = card.hits || 1;
      let per = card.power + (card.blockScale ? game.playerBlock : 0);
      if (game.combo >= 4) per += 2; // a deep combo sharpens every blade
      let dealt = 0;
      for (let h = 0; h < hits; h++) dealt += strikeFoe(game, per, card.pierce);
      if (card.lifesteal && dealt > 0) { // Drain: heal back half of what landed
        const heal = Math.floor(dealt / 2);
        if (heal > 0) {
          game.playerHp = Math.min(PLAYER_MAX_HP, game.playerHp + heal);
          floatText(game, PLAYER_ANCHOR, `+${heal} DRAIN`, '#8fe06a', 32);
          sfx.heal();
        }
      }
      if (card.selfHarm) { // Overload: the recoil is paid in your own blood
        game.playerHp -= card.selfHarm;
        floatText(game, PLAYER_ANCHOR, `-${card.selfHarm} RECOIL`, '#ff6b5c', 30);
        game.shake = Math.max(game.shake, 200);
      }
      if (checkDefeat(game)) break; // thorns or recoil may have ended the run
      if (card.burn) { game.foeBurn += card.burn; floatText(game, FOE_ANCHOR, `BURNING +${card.burn}`, '#c99aff', 28); }
      break;
    }
    case 'guard':
      game.playerBlock += card.power;
      floatText(game, PLAYER_ANCHOR, `+${card.power} BLOCK`, '#5db4ff', 34);
      if (card.thorns) { // Thornmail: the ward bites back until your next turn
        game.playerThorns = Math.max(game.playerThorns, card.thorns);
        floatText(game, PLAYER_ANCHOR, `THORNS ${card.thorns}`, '#a8d94e', 28);
      }
      if (card.draw) { drawCards(game, card.draw); floatText(game, PLAYER_ANCHOR, `DRAW ${card.draw}`, '#8fe06a', 28); }
      sfx.block();
      break;
    case 'skill':
      if (card.draw) { drawCards(game, card.draw); floatText(game, PLAYER_ANCHOR, `DRAW ${card.draw}`, '#8fe06a', 30); }
      else if (card.strength) { // the Banner: every later hit lands harder
        game.playerStrength += card.strength;
        floatText(game, PLAYER_ANCHOR, `STR +${card.strength}`, '#e8b23a', 32);
        sfx.turn();
      }
      else if (card.id === 'duellists-step') { game.energy += 1; drawCards(game, 1); floatText(game, PLAYER_ANCHOR, '+1 ENERGY', '#8fe06a', 30); }
      else {
        game.playerHp = Math.min(PLAYER_MAX_HP, game.playerHp + card.power);
        if (card.id === 'phoenix-heart') game.playerBurn = 0;
        floatText(game, PLAYER_ANCHOR, `+${card.power} HP`, '#8fe06a', 36);
        sfx.heal();
      }
      break;
    case 'curse':
      game.foeBurn += card.burn;
      floatText(game, FOE_ANCHOR, `BURNING +${card.burn}`, '#c99aff', 34);
      sfx.burn();
      break;
    default:
      break;
  }
  checkStageCleared(game);
}

export function endTurn(game) {
  if (game.screen !== 'battle' || game.flyCard) return;
  game.banner = { text: 'ENEMY TURN', t: 0, life: 900 };
  // The hand is spent: unplayed cards are discarded as the foe moves.
  game.discard.push(...game.hand);
  game.hand = [];
  game.pending.push({ delay: 550, run: () => resolveIntent(game) });
}

function resolveIntent(game) {
  if (game.screen !== 'battle') return;
  const intent = game.intent;
  if (intent) {
    if (intent.intent === 'attack') {
      const raw = intent.value + game.foeStrength;
      const blocked = Math.min(game.playerBlock, raw);
      game.playerBlock -= blocked;
      const through = raw - blocked;
      game.playerHp -= through;
      if (blocked > 0) floatText(game, PLAYER_ANCHOR, `BLOCKED ${blocked}`, '#5db4ff', 26);
      if (through > 0) { floatText(game, PLAYER_ANCHOR, `-${through}`, '#ff6b5c', 44); game.shake = 260; }
      sfx.hit(through >= 10);
      if (game.playerThorns > 0) { // Thornmail answers the swing, hit or blocked
        game.foeHp -= game.playerThorns;
        game.stats.damage += game.playerThorns;
        game.score += game.playerThorns * 10;
        floatText(game, FOE_ANCHOR, `THORNS -${game.playerThorns}`, '#a8d94e', 30);
        spawnSparks(game, FOE_ANCHOR.x, FOE_ANCHOR.y, 7, '#a8d94e');
        sfx.hit(false);
      }
    } else if (intent.intent === 'defend') {
      game.foeBlock += intent.value;
      floatText(game, FOE_ANCHOR, `+${intent.value} BLOCK`, '#5db4ff', 30);
      sfx.block();
    } else if (intent.intent === 'burn') {
      game.playerBurn += intent.value;
      floatText(game, PLAYER_ANCHOR, `BURNING +${intent.value}`, '#c99aff', 30);
      sfx.burn();
    } else if (intent.intent === 'buff') {
      game.foeStrength += intent.value;
      floatText(game, FOE_ANCHOR, `STRENGTH +${intent.value}`, '#e8b23a', 30);
    }
  }
  // The foe's own burning bites before it plans anew.
  if (game.foeBurn > 0) {
    game.foeHp -= game.foeBurn;
    game.stats.damage += game.foeBurn;
    floatText(game, FOE_ANCHOR, `-${game.foeBurn} BURN`, '#c99aff', 30);
    game.foeBurn -= 1;
  }
  if (checkStageCleared(game)) return;
  if (checkDefeat(game)) return;
  game.turn += 1;
  game.intent = chooseIntent(game.foe, game.rand);
  game.pending.push({ delay: 450, run: () => { if (game.screen === 'battle') startPlayerTurn(game); } });
}

function checkStageCleared(game) {
  if (game.screen !== 'battle' || game.foeHp > 0) return false;
  game.stats.stagesCleared += 1;
  game.score += 250 + game.playerHp * 5;
  game.pending = [];
  game.flyCard = null;
  if (game.stageIndex >= FOES.length - 1) {
    game.stars = game.playerHp >= 40 ? 3 : game.playerHp >= 20 ? 2 : 1;
    game.screen = 'victory';
    spawnConfetti(game);
    sfx.win();
  } else {
    const next = game.stageIndex + 1;
    game.banner = { text: 'STAGE CLEAR!', t: 0, life: 1300 };
    game.playerHp = Math.min(PLAYER_MAX_HP, game.playerHp + 12); // a breather between stages
    game.pending.push({ delay: 1200, run: () => startStage(game, next) });
  }
  return true;
}

function checkDefeat(game) {
  if (game.playerHp > 0 || game.screen !== 'battle') return false;
  game.screen = 'defeat';
  game.pending = [];
  sfx.lose();
  return true;
}

export function spawnConfetti(game) {
  const colors = ['#ffd23c', '#ff7a3c', '#8fe06a', '#5db4ff', '#c99aff'];
  for (let i = 0; i < 130; i++) {
    game.confetti.push({
      x: game.rand() * 1280, y: -20 - game.rand() * 260,
      w: 6 + game.rand() * 7, h: 8 + game.rand() * 9,
      vy: 90 + game.rand() * 170, vx: (game.rand() - 0.5) * 60,
      rot: game.rand() * Math.PI, vr: (game.rand() - 0.5) * 6,
      color: colors[i % colors.length],
    });
  }
}

// update advances every timed thing render.js draws: scheduled effects,
// floating damage numbers, the card in flight, the banner and confetti.
export function update(game, dtMs) {
  game.time += dtMs;
  const dt = dtMs / 1000;
  for (const p of game.pending) p.delay -= dtMs;
  const due = game.pending.filter((p) => p.delay <= 0);
  game.pending = game.pending.filter((p) => p.delay > 0);
  for (const p of due) p.run();
  game.floats = game.floats.filter((f) => (f.t += dtMs) < f.life);
  for (const s of game.sparks) { // sparks fly out, drag, and fall
    s.t += dtMs;
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.vy += 340 * dt; s.vx *= 0.985;
  }
  game.sparks = game.sparks.filter((s) => s.t < s.life);
  if (game.flyCard && (game.flyCard.t += dtMs) >= game.flyCard.life) game.flyCard = null;
  if (game.banner && (game.banner.t += dtMs) >= game.banner.life) game.banner = null;
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dtMs);
  if (game.foeFlash > 0) game.foeFlash = Math.max(0, game.foeFlash - dtMs);
  for (const c of game.confetti) {
    c.y += c.vy * dt; c.x += c.vx * dt; c.rot += c.vr * dt;
    if (c.y > 830) { c.y = -20; c.x = game.rand() * 1280; }
  }
}
