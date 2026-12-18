// The EMBERFALL card pool: four tribes told apart by colour and shape, never by text alone.
// Ember = flame (red), Tide = wave (blue), Grove = leaf (green), Storm = bolt (violet).
// Keywords: guard (must be attacked first), rush (attacks the turn it lands),
// venom (destroys any creature it wounds), drain (heals your hero for the damage dealt).

export const TRIBES = {
  ember: { label: 'Ember', color: '#e8490f', deep: '#7a1e05', soft: '#ffd9c2', glyph: 'flame' },
  tide:  { label: 'Tide',  color: '#1479c9', deep: '#073a63', soft: '#c9e8ff', glyph: 'wave' },
  grove: { label: 'Grove', color: '#2e9e4f', deep: '#0f4d24', soft: '#d2f2da', glyph: 'leaf' },
  storm: { label: 'Storm', color: '#7b3fd4', deep: '#341260', soft: '#e7d7ff', glyph: 'bolt' },
};

export const KEYWORD_TEXT = {
  guard: 'GUARD — enemies must attack this first.',
  rush: 'RUSH — attacks the turn it lands.',
  venom: 'VENOM — destroys any creature it wounds.',
  drain: 'DRAIN — heals your hero as it wounds.',
};

// kind: 'creature' fights on the board; 'spell' resolves at once and needs a target
// ('any' = a creature or a hero, 'hero' = your own hero, 'none' = no target).
export const CARD_POOL = [
  { id: 'cinder-imp',    name: 'Cinder Imp',    tribe: 'ember', kind: 'creature', cost: 1, atk: 2, hp: 1, art: 'imp',     keywords: ['rush'],            text: 'RUSH. Small, loud, already swinging.' },
  { id: 'ash-fox',       name: 'Ash Fox',       tribe: 'ember', kind: 'creature', cost: 2, atk: 3, hp: 2, art: 'fox',     keywords: [],                  text: 'It steals warmth from campfires.' },
  { id: 'magma-golem',   name: 'Magma Golem',   tribe: 'ember', kind: 'creature', cost: 5, atk: 5, hp: 6, art: 'golem',   keywords: ['guard'],           text: 'GUARD. A mountain that learned to walk.' },
  { id: 'pyre-phoenix',  name: 'Pyre Phoenix',  tribe: 'ember', kind: 'creature', cost: 7, atk: 7, hp: 6, art: 'phoenix', keywords: ['rush'],            text: 'RUSH. The sky catches fire politely.' },
  { id: 'kindle-spark',  name: 'Kindle Spark',  tribe: 'ember', kind: 'spell',    cost: 1, art: 'spark',   keywords: [], damage: 2, target: 'any',  text: 'Deal 2 damage to anything.' },
  { id: 'falling-star',  name: 'Falling Star',  tribe: 'ember', kind: 'spell',    cost: 4, art: 'star',    keywords: [], damage: 5, target: 'any',  text: 'Deal 5 damage to anything.' },

  { id: 'reef-crab',     name: 'Reef Crab',     tribe: 'tide',  kind: 'creature', cost: 2, atk: 1, hp: 4, art: 'crab',    keywords: ['guard'],           text: 'GUARD. The tide leaves its shield behind.' },
  { id: 'mist-serpent',  name: 'Mist Serpent',  tribe: 'tide',  kind: 'creature', cost: 3, atk: 3, hp: 3, art: 'serpent', keywords: ['drain'],           text: 'DRAIN. It drinks the fog, and you.' },
  { id: 'harbor-turtle', name: 'Harbor Turtle', tribe: 'tide',  kind: 'creature', cost: 4, atk: 2, hp: 7, art: 'turtle',  keywords: ['guard'],           text: 'GUARD. Ships have docked on slower things.' },
  { id: 'deep-leviathan',name: 'Deep Leviathan',tribe: 'tide',  kind: 'creature', cost: 8, atk: 8, hp: 9, art: 'whale',   keywords: [],                  text: 'The harbour bell rings by itself now.' },
  { id: 'second-wind',   name: 'Second Wind',   tribe: 'tide',  kind: 'spell',    cost: 2, art: 'wind',    keywords: [], heal: 5, draw: 1, target: 'hero', text: 'Heal your hero 5. Draw a card.' },
  { id: 'undertow',      name: 'Undertow',      tribe: 'tide',  kind: 'spell',    cost: 3, art: 'wave',    keywords: [], damage: 3, draw: 1, target: 'any', text: 'Deal 3 damage. Draw a card.' },

  { id: 'thorn-sprite',  name: 'Thorn Sprite',  tribe: 'grove', kind: 'creature', cost: 1, atk: 1, hp: 1, art: 'sprite',  keywords: ['venom'],           text: 'VENOM. Mind the tiny spear.' },
  { id: 'moss-stag',     name: 'Moss Stag',     tribe: 'grove', kind: 'creature', cost: 3, atk: 4, hp: 3, art: 'stag',    keywords: [],                  text: 'Antlers older than the road.' },
  { id: 'elder-treant',  name: 'Elder Treant',  tribe: 'grove', kind: 'creature', cost: 6, atk: 5, hp: 8, art: 'treant',  keywords: ['guard', 'drain'],  text: 'GUARD. DRAIN. Roots remember every rain.' },
  { id: 'bramble-wolf',  name: 'Bramble Wolf',  tribe: 'grove', kind: 'creature', cost: 4, atk: 5, hp: 4, art: 'wolf',    keywords: ['rush'],            text: 'RUSH. The hedge is hunting tonight.' },
  { id: 'wild-growth',   name: 'Wild Growth',   tribe: 'grove', kind: 'spell',    cost: 2, art: 'sprout',  keywords: [], draw: 2, target: 'none',           text: 'Draw 2 cards.' },
  { id: 'thicket-mend',  name: 'Thicket Mend',  tribe: 'grove', kind: 'spell',    cost: 3, art: 'leaf',    keywords: [], heal: 4, draw: 1, target: 'hero', text: 'Heal your hero 4. Draw a card.' },

  { id: 'volt-bat',      name: 'Volt Bat',      tribe: 'storm', kind: 'creature', cost: 2, atk: 2, hp: 2, art: 'bat',     keywords: ['rush'],            text: 'RUSH. Static with wings.' },
  { id: 'gale-owl',      name: 'Gale Owl',      tribe: 'storm', kind: 'creature', cost: 3, atk: 3, hp: 4, art: 'owl',     keywords: [],                  text: 'It has seen your hand. It is unimpressed.' },
  { id: 'thunder-roc',   name: 'Thunder Roc',   tribe: 'storm', kind: 'creature', cost: 6, atk: 6, hp: 6, art: 'roc',     keywords: ['rush'],            text: 'RUSH. Weather, arriving all at once.' },
  { id: 'static-wraith', name: 'Static Wraith', tribe: 'storm', kind: 'creature', cost: 4, atk: 4, hp: 3, art: 'wraith',  keywords: ['venom'],           text: 'VENOM. A whisper in the wires.' },
  { id: 'chain-lightning',name: 'Chain Lightning',tribe: 'storm',kind: 'spell',   cost: 3, art: 'bolt',    keywords: [], damage: 4, target: 'any',  text: 'Deal 4 damage to anything.' },
  { id: 'storm-surge',   name: 'Storm Surge',   tribe: 'storm', kind: 'spell',    cost: 5, art: 'surge',   keywords: [], damage: 3, draw: 1, target: 'any', text: 'Deal 3 damage. Draw a card.' },
];

export const cardById = (id) => CARD_POOL.find((c) => c.id === id);

// A 24-card deck: two copies of the cheap and mid cards, one of each finisher,
// shuffled with the caller's seeded random so screenshot staging stays reproducible.
export function buildDeck(random) {
  const ids = [];
  for (const card of CARD_POOL) {
    ids.push(card.id);
    if (card.cost <= 5) ids.push(card.id);
  }
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids.slice(0, 24);
}
