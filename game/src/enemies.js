// enemies.js — the five foes of the Emberfall climb, weakest to the Boss.
// Every foe telegraphs its next move as an intent the player can read and
// counter during their turn: a sword with a number means an attack for that
// much, a shield means it will raise Block, a flame means it will set the
// player Burning. The engine picks the intent, shows it, then carries it out.

export const INTENT_STYLE = {
  attack: { color: '#e5482e', label: 'ATTACK' },
  defend: { color: '#4d94d6', label: 'DEFEND' },
  burn:   { color: '#b678e8', label: 'IGNITE' },
  buff:   { color: '#e8b23a', label: 'ROAR' },
};

export const FOES = [
  {
    id: 'bramble-imp', name: 'Bramble Imp', title: 'Stage 1 · The Gate Pest',
    maxHp: 28, handSize: 3, portrait: 'imp',
    moves: [
      { intent: 'attack', value: 5, weight: 5 },
      { intent: 'attack', value: 7, weight: 3 },
      { intent: 'defend', value: 6, weight: 2 },
    ],
    taunt: 'It guards the gate with a stolen spoon.',
  },
  {
    id: 'ember-wraith', name: 'Ember Wraith', title: 'Stage 2 · The Ash Wraith',
    maxHp: 38, handSize: 3, portrait: 'wraith',
    moves: [
      { intent: 'attack', value: 6, weight: 4 },
      { intent: 'attack', value: 9, weight: 2 },
      { intent: 'defend', value: 8, weight: 2 },
      { intent: 'burn', value: 2, weight: 3 },
    ],
    taunt: 'It wears the ashes of the last knight who climbed.',
  },
  {
    id: 'cinder-knight', name: 'Cinder Knight', title: 'Stage 3 · The Fallen Guard',
    maxHp: 46, handSize: 4, portrait: 'knight',
    moves: [
      { intent: 'attack', value: 8, weight: 4 },
      { intent: 'attack', value: 11, weight: 3 },
      { intent: 'defend', value: 10, weight: 3 },
      { intent: 'burn', value: 2, weight: 2 },
    ],
    taunt: 'His armour still smoulders from the last duel.',
  },
  {
    id: 'thornback-golem', name: 'Thornback Golem', title: 'Stage 4 · ELITE of the Cinder Deep',
    maxHp: 64, handSize: 4, portrait: 'golem', thorns: 2,
    moves: [
      { intent: 'attack', value: 10, weight: 4 },
      { intent: 'attack', value: 14, weight: 2 },
      { intent: 'defend', value: 12, weight: 3 },
      { intent: 'buff', value: 2, weight: 1 },
    ],
    taunt: 'Every blow you land, its thorns answer. Chip it, burn it, pierce it.',
  },
  {
    id: 'ashen-dragon', name: 'Ashen Dragon', title: 'Stage 5 · BOSS of Emberfall',
    maxHp: 68, handSize: 5, portrait: 'dragon',
    moves: [
      { intent: 'attack', value: 12, weight: 4 },
      { intent: 'attack', value: 14, weight: 2 },
      { intent: 'defend', value: 12, weight: 2 },
      { intent: 'burn', value: 2, weight: 2 },
      { intent: 'buff', value: 3, weight: 1 },
    ],
    taunt: 'Every card you own, it has eaten a hundred of.',
  },
];

// Weighted pick of the foe's next intent; `rand` is injected so tests and
// staged screenshots can make the table deterministic.
export function chooseIntent(foe, rand) {
  const total = foe.moves.reduce((sum, m) => sum + m.weight, 0);
  let roll = rand() * total;
  for (const move of foe.moves) {
    roll -= move.weight;
    if (roll <= 0) return { ...move };
  }
  return { ...foe.moves[0] };
}

export function intentText(intent) {
  if (!intent) return '';
  switch (intent.intent) {
    case 'attack': return `Will strike for ${intent.value}`;
    case 'defend': return `Will raise ${intent.value} Block`;
    case 'burn': return `Will set you Burning ${intent.value}`;
    case 'buff': return `Will roar: +${intent.value} Strength`;
    default: return '';
  }
}
