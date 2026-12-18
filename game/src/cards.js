'use strict';
/* Ember Ledger — card catalogue: four suits, twenty unique cards.
   Every card is a decision: cheap blockers, piercers that punish shields,
   surge cards that bend next round's energy, drain, echo and banish. */
window.EL = window.EL || {};

EL.SUITS = {
  ember: { name: 'Ember', glyph: '▲', color: '#ff7a1a', deep: '#8a2d00', soft: '#ffe3c2' },
  tide:  { name: 'Tide',  glyph: '◆', color: '#1e9be0', deep: '#064a73', soft: '#d3efff' },
  thorn: { name: 'Thorn', glyph: '♣', color: '#35b558', deep: '#0d5c28', soft: '#d9f6df' },
  void:  { name: 'Void',  glyph: '☾', color: '#9b4dff', deep: '#3d1473', soft: '#ecdfff' }
};

/* ability: shield | pierce | surge | drain | echo | banish | none
   atk = damage dealt each combat, def = the card's health. */
EL.CARDS = [
  { id: 'cinder-squire',  name: 'Cinder Squire',  suit: 'ember', cost: 1, atk: 2, def: 2, ability: 'none',   text: 'Eager. Flammable.' },
  { id: 'ember-knight',   name: 'Ember Knight',   suit: 'ember', cost: 3, atk: 4, def: 4, ability: 'pierce', text: 'PIERCE — ignores Shield, spills to hero.' },
  { id: 'ash-duelist',    name: 'Ash Duelist',    suit: 'ember', cost: 2, atk: 3, def: 2, ability: 'pierce', text: 'PIERCE — ignores Shield, spills to hero.' },
  { id: 'forge-titan',    name: 'Forge Titan',    suit: 'ember', cost: 6, atk: 7, def: 7, ability: 'none',   text: 'The ledger bends around it.' },
  { id: 'spark-ledger',   name: 'Spark Ledger',   suit: 'ember', cost: 2, atk: 2, def: 3, ability: 'surge',  text: 'SURGE — +1 energy next round.' },
  { id: 'tide-warden',    name: 'Tide Warden',    suit: 'tide',  cost: 2, atk: 1, def: 5, ability: 'shield', text: 'SHIELD — blocks first hit.' },
  { id: 'reef-singer',    name: 'Reef Singer',    suit: 'tide',  cost: 3, atk: 3, def: 4, ability: 'drain',  text: 'DRAIN — heal hero 2 on strike.' },
  { id: 'undertow',       name: 'Undertow',       suit: 'tide',  cost: 4, atk: 5, def: 4, ability: 'banish', text: 'BANISH — exile cheapest enemy.' },
  { id: 'pearl-archivist',name: 'Pearl Archivist',suit: 'tide',  cost: 1, atk: 1, def: 3, ability: 'surge',  text: 'SURGE — +1 energy next round.' },
  { id: 'storm-bell',     name: 'Storm Bell',     suit: 'tide',  cost: 5, atk: 6, def: 5, ability: 'shield', text: 'SHIELD — blocks first hit.' },
  { id: 'thorn-scout',    name: 'Thorn Scout',    suit: 'thorn', cost: 1, atk: 2, def: 1, ability: 'none',   text: 'First through the hedge.' },
  { id: 'briar-matriarch',name: 'Briar Matriarch',suit: 'thorn', cost: 4, atk: 4, def: 6, ability: 'shield', text: 'SHIELD — blocks first hit.' },
  { id: 'sap-thief',      name: 'Sap Thief',      suit: 'thorn', cost: 2, atk: 2, def: 3, ability: 'drain',  text: 'DRAIN — heal hero 2 on strike.' },
  { id: 'mirror-vine',    name: 'Mirror Vine',    suit: 'thorn', cost: 3, atk: 1, def: 4, ability: 'echo',   text: 'ECHO — copies other lane ATK.' },
  { id: 'elder-oak',      name: 'Elder Oak',      suit: 'thorn', cost: 7, atk: 6, def: 10, ability: 'shield', text: 'SHIELD — blocks first hit.' },
  { id: 'void-acolyte',   name: 'Void Acolyte',   suit: 'void',  cost: 2, atk: 3, def: 3, ability: 'none',   text: 'Reads the margins.' },
  { id: 'eclipse-herald', name: 'Eclipse Herald', suit: 'void',  cost: 5, atk: 6, def: 6, ability: 'pierce', text: 'PIERCE — ignores Shield, spills to hero.' },
  { id: 'null-registrar', name: 'Null Registrar', suit: 'void',  cost: 4, atk: 3, def: 5, ability: 'banish', text: 'BANISH — exile cheapest enemy.' },
  { id: 'echo-phantom',   name: 'Echo Phantom',   suit: 'void',  cost: 3, atk: 2, def: 3, ability: 'echo',   text: 'ECHO — copies other lane ATK.' },
  { id: 'last-auditor',   name: 'The Last Auditor', suit: 'void', cost: 8, atk: 9, def: 8, ability: 'drain', text: 'DRAIN — heal hero 2 on strike.' }
];

EL.cardById = function (id) {
  for (const c of EL.CARDS) if (c.id === id) return c;
  return EL.CARDS[0];
};

/* A fresh live instance of a catalogue card, with its own health/shield. */
EL.instantiate = function (id) {
  const base = EL.cardById(id);
  return {
    uid: Math.random().toString(36).slice(2, 9),
    id: base.id, name: base.name, suit: base.suit, cost: base.cost,
    atk: base.atk, def: base.def, hp: base.def,
    ability: base.ability, text: base.text,
    shieldUp: base.ability === 'shield'
  };
};

/* 26-card deck: cheap curve plus the heavy finishers, shuffled. */
EL.buildDeck = function () {
  const recipe = [
    'cinder-squire', 'cinder-squire', 'thorn-scout', 'pearl-archivist',
    'ash-duelist', 'tide-warden', 'sap-thief', 'void-acolyte', 'spark-ledger',
    'ember-knight', 'reef-singer', 'mirror-vine', 'echo-phantom',
    'briar-matriarch', 'undertow', 'null-registrar',
    'storm-bell', 'eclipse-herald', 'forge-titan', 'elder-oak', 'last-auditor',
    'ember-knight', 'tide-warden', 'ash-duelist', 'briar-matriarch', 'reef-singer'
  ];
  const deck = recipe.map(EL.instantiate);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = deck[i]; deck[i] = deck[j]; deck[j] = t;
  }
  return deck;
};
