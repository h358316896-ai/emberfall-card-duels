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
  { id: 'ember-siphon', name: 'Ember Siphon',  cost: 0, kind: 'skill',  power: 2,
    text: 'Draw 2 cards.', glyph: 'spiral' },
  { id: 'kindling-curse', name: 'Kindling Curse', cost: 1, kind: 'curse', power: 3, burn: 3,
    text: 'Set 3 Burning. It bites every turn.', glyph: 'curse' },
  { id: 'duellists-step', name: "Duellist's Step", cost: 0, kind: 'skill', power: 1,
    text: 'Gain 1 Energy and draw 1 card.', glyph: 'boots' },
  { id: 'riposte',      name: 'Riposte',       cost: 1, kind: 'attack', power: 4, blockScale: true,
    text: 'Deal 4 + your Block as damage.', glyph: 'riposte' },
  { id: 'phoenix-heart', name: 'Phoenix Heart', cost: 2, kind: 'skill', power: 9,
    text: 'Heal 9 HP and cleanse your Burning.', glyph: 'phoenix' },
];

// The starter deck the run begins with: two copies of the basics, one of
// each trick, so an early hand already offers a real decision.
export function buildStarterDeck() {
  const byId = new Map(CARD_LIBRARY.map((c) => [c.id, c]));
  const ids = [
    'ember-slash', 'ember-slash', 'heavy-maul', 'twin-fangs',
    'aegis-guard', 'aegis-guard', 'iron-wall', 'mending-charm',
    'ember-siphon', 'kindling-curse', 'duellists-step', 'riposte',
    'ember-nova', 'phoenix-heart',
  ];
  return ids.map((id, i) => ({ ...byId.get(id), uid: `${id}#${i}` }));
}

export function cardById(id) {
  return CARD_LIBRARY.find((c) => c.id === id);
}
