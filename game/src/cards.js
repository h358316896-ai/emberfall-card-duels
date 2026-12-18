// cards.js — the Emberfall deck: every card the player can draw.
// A card is plain data: a cost in energy, a kind that fixes its colour band
// and shape (attack = red flame, guard = blue shield, skill = green leaf,
// curse = purple ember), the big numbers the table shows, and an effect tag
// the battle engine in state.js knows how to resolve.

export const KIND_STYLE = {
  attack: { band: '#c33d21', glow: '#ff7a3c', label: 'ATTACK' },
  guard:  { band: '#27618f', glow: '#5db4ff', label: 'GUARD' },
  skill:  { band: '#3d7a35', glow: '#8fe06a', label: 'SKILL' },
  curse:  { band: '#6d3a9e', glow: '#c99aff', label: 'CURSE' },
};

export const CARD_LIBRARY = [
  { id: 'ember-slash',  name: 'Ember Slash',   cost: 1, kind: 'attack', power: 6,
    text: 'Deal 6 damage.', glyph: 'slash' },
  { id: 'heavy-maul',   name: 'Heavy Maul',    cost: 2, kind: 'attack', power: 11,
    text: 'Deal 11 damage.', glyph: 'maul' },
  { id: 'twin-fangs',   name: 'Twin Fangs',    cost: 1, kind: 'attack', power: 3, hits: 2,
    text: 'Deal 3 damage twice. Feeds the combo.', glyph: 'fangs' },
  { id: 'ember-nova',   name: 'Ember Nova',    cost: 3, kind: 'attack', power: 14, burn: 2,
    text: 'Deal 14 damage and set 2 Burning.', glyph: 'nova' },
  { id: 'aegis-guard',  name: 'Aegis Guard',   cost: 1, kind: 'guard',  power: 8,
    text: 'Gain 8 Block.', glyph: 'shield' },
  { id: 'iron-wall',    name: 'Iron Wall',     cost: 2, kind: 'guard',  power: 15,
    text: 'Gain 15 Block.', glyph: 'wall' },
  { id: 'mending-charm', name: 'Mending Charm', cost: 1, kind: 'skill', power: 5,
    text: 'Heal 5 HP.', glyph: 'leaf' },
  { id: 'ember-siphon', name: 'Ember Siphon',  cost: 0, kind: 'skill',  power: 2, draw: 2,
    text: 'Draw 2 cards.', glyph: 'spiral' },
  { id: 'kindling-curse', name: 'Kindling Curse', cost: 1, kind: 'curse', power: 3, burn: 3,
    text: 'Set 3 Burning. It bites every turn.', glyph: 'curse' },
  { id: 'duellists-step', name: "Duellist's Step", cost: 0, kind: 'skill', power: 1,
    text: 'Gain 1 Energy and draw 1 card.', glyph: 'boots' },
  { id: 'riposte',      name: 'Riposte',       cost: 1, kind: 'attack', power: 4, blockScale: true,
    text: 'Deal 4 + your Block as damage.', glyph: 'riposte' },
  { id: 'phoenix-heart', name: 'Phoenix Heart', cost: 2, kind: 'skill', power: 9,
    text: 'Heal 9 HP and cleanse your Burning.', glyph: 'phoenix' },
  { id: 'flurry-of-embers', name: 'Flurry of Embers', cost: 1, kind: 'attack', power: 2, hits: 3,
    text: 'Deal 2 damage three times. A combo feast.', glyph: 'flurry' },
  { id: 'dragonpiercer', name: 'Dragonpiercer', cost: 2, kind: 'attack', power: 9, pierce: true,
    text: 'Deal 9 damage. Ignores Block entirely.', glyph: 'pierce' },
  { id: 'battle-tactics', name: 'Battle Tactics', cost: 1, kind: 'skill', power: 3, draw: 3,
    text: 'Draw 3 cards. A full hand is a full plan.', glyph: 'tactics' },
  { id: 'wildfire',     name: 'Wildfire',      cost: 2, kind: 'curse', power: 5, burn: 5,
    text: 'Set 5 Burning. It bites every turn.', glyph: 'wildfire' },
  { id: 'bloodfeast-fang', name: 'Bloodfeast Fang', cost: 2, kind: 'attack', power: 8, lifesteal: true,
    text: 'Deal 8 damage. Heal for half of what lands.', glyph: 'fang' },
  { id: 'bulwark-surge', name: 'Bulwark Surge', cost: 1, kind: 'guard', power: 6, draw: 1,
    text: 'Gain 6 Block and draw 1 card.', glyph: 'bulwark' },
];

// The starter deck the run begins with: two copies of the basics, one of
// each trick — and, since the deck grew to twenty, one of each of the six
// new arts (multi-hit, Pierce, Drain, deep draws) so they show up early.
export function buildStarterDeck() {
  const byId = new Map(CARD_LIBRARY.map((c) => [c.id, c]));
  const ids = [
    'ember-slash', 'ember-slash', 'heavy-maul', 'twin-fangs',
    'aegis-guard', 'aegis-guard', 'iron-wall', 'mending-charm',
    'ember-siphon', 'kindling-curse', 'duellists-step', 'riposte',
    'ember-nova', 'phoenix-heart',
    'flurry-of-embers', 'dragonpiercer', 'battle-tactics',
    'wildfire', 'bloodfeast-fang', 'bulwark-surge',
  ];
  return ids.map((id, i) => ({ ...byId.get(id), uid: `${id}#${i}` }));
}

export function cardById(id) {
  return CARD_LIBRARY.find((c) => c.id === id);
}
