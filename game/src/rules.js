// EMBERFALL rules: turns, ember, combat, keywords, fatigue — and the Ash Warden's brain.
// Pure state transitions with an event log, so the renderer can animate what just happened
// and the whole game can be simulated headlessly in tests.
import { buildDeck, cardById } from './cards.js';

export const HERO_HP = 24;
export const MAX_BOARD = 5;
export const MAX_HAND = 7;
export const MAX_EMBER = 8;

let nextUid = 1;

export function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeSide(name, deck) {
  return {
    name, hp: HERO_HP, maxHp: HERO_HP, ember: 0, maxEmber: 0,
    deck, hand: [], board: [], fatigue: 0, turnsTaken: 0,
  };
}

export function newGame(seed = Date.now() % 2147483647) {
  const random = seededRandom(seed);
  const state = {
    seed, random, turn: 0, active: 'player', phase: 'title',
    player: makeSide('You', buildDeck(random)),
    warden: makeSide('Ash Warden', buildDeck(random)),
    log: [], winner: null, stats: { played: 0, damageDealt: 0, creaturesLost: 0 },
  };
  for (let i = 0; i < 4; i++) { drawCard(state, 'player'); drawCard(state, 'warden'); }
  // Opening hands always hold a cheap card, so turn one is a decision, not a pass.
  for (const side of ['player', 'warden']) {
    const s = state[side];
    if (s.hand.some((id) => cardById(id).cost <= 1)) continue;
    const at = s.deck.findIndex((id) => cardById(id).cost <= 1);
    if (at !== -1) [s.hand[0], s.deck[at]] = [s.deck[at], s.hand[0]];
  }
  return state;
}

export const other = (side) => (side === 'player' ? 'warden' : 'player');

function emit(state, event) { state.log.push(event); return event; }

export function drawCard(state, side) {
  const s = state[side];
  if (s.deck.length === 0) {
    s.fatigue += 1;
    damageHero(state, side, s.fatigue, 'fatigue');
    emit(state, { type: 'fatigue', side, amount: s.fatigue });
    return null;
  }
  const id = s.deck.pop();
  if (s.hand.length >= MAX_HAND) {
    emit(state, { type: 'burn', side, cardId: id });
    return null;
  }
  s.hand.push(id);
  emit(state, { type: 'draw', side });
  return id;
}

export function startTurn(state, side) {
  const s = state[side];
  state.active = side;
  s.turnsTaken += 1;
  if (side === 'player') state.turn += 1;
  s.maxEmber = Math.min(MAX_EMBER, s.maxEmber + 1);
  s.ember = s.maxEmber;
  for (const c of s.board) { c.ready = true; c.justPlayed = false; }
  if (s.turnsTaken > 1 || side === 'warden') drawCard(state, side);
  emit(state, { type: 'turn', side, ember: s.maxEmber });
}

export function canPlay(state, side, handIndex) {
  const s = state[side];
  const card = cardById(s.hand[handIndex]);
  if (!card || state.winner || state.active !== side) return false;
  if (card.cost > s.ember) return false;
  if (card.kind === 'creature' && s.board.length >= MAX_BOARD) return false;
  return true;
}

// target: { side, uid } for a creature, { side, hero: true } for a hero, or null.
export function playCard(state, side, handIndex, target = null) {
  if (!canPlay(state, side, handIndex)) return false;
  const s = state[side];
  const card = cardById(s.hand[handIndex]);
  if (card.kind === 'spell' && card.target === 'any' && !target) return false;
  s.hand.splice(handIndex, 1);
  s.ember -= card.cost;
  if (side === 'player') state.stats.played += 1;
  emit(state, { type: 'play', side, cardId: card.id });

  if (card.kind === 'creature') {
    s.board.push({
      uid: nextUid++, cardId: card.id, atk: card.atk, hp: card.hp, maxHp: card.hp,
      keywords: [...card.keywords], ready: card.keywords.includes('rush'), justPlayed: true,
    });
    return true;
  }
  if (card.damage && target) dealDamage(state, side, target, card.damage);
  if (card.heal) {
    s.hp = Math.min(s.maxHp, s.hp + card.heal);
    emit(state, { type: 'heal', side, amount: card.heal });
  }
  for (let i = 0; i < (card.draw || 0); i++) drawCard(state, side);
  checkWinner(state);
  return true;
}

export function findCreature(state, side, uid) {
  return state[side].board.find((c) => c.uid === uid) || null;
}

// Legal attack targets for a creature: guards first, otherwise everything including the hero.
export function attackTargets(state, side) {
  const foe = state[other(side)];
  const guards = foe.board.filter((c) => c.keywords.includes('guard'));
  const pool = guards.length ? guards : foe.board;
  const targets = pool.map((c) => ({ side: other(side), uid: c.uid }));
  if (!guards.length) targets.push({ side: other(side), hero: true });
  return targets;
}

export function canAttack(state, side, uid) {
  const c = findCreature(state, side, uid);
  return Boolean(c && c.ready && c.atk > 0 && state.active === side && !state.winner);
}

export function attack(state, side, uid, target) {
  if (!canAttack(state, side, uid)) return false;
  const legal = attackTargets(state, side);
  const ok = legal.some((t) => t.side === target.side && t.uid === target.uid && Boolean(t.hero) === Boolean(target.hero));
  if (!ok) return false;
  const attacker = findCreature(state, side, uid);
  attacker.ready = false;
  emit(state, { type: 'attack', side, uid, target });
  dealDamage(state, side, target, attacker.atk, attacker);
  if (!target.hero) {
    const defender = findCreature(state, target.side, target.uid);
    if (defender && defender.hp > 0) {
      hurtCreature(state, side, uid, defender.atk, defender);
    }
  }
  sweepDead(state);
  checkWinner(state);
  return true;
}

function dealDamage(state, fromSide, target, amount, sourceCreature = null) {
  if (target.hero) {
    damageHero(state, target.side, amount, 'hit');
    if (fromSide === 'player') state.stats.damageDealt += amount;
    if (sourceCreature?.keywords.includes('drain')) drainHeal(state, fromSide, amount);
  } else {
    hurtCreature(state, target.side, target.uid, amount, sourceCreature);
    if (sourceCreature?.keywords.includes('drain')) drainHeal(state, fromSide, amount);
  }
  sweepDead(state);
}

function hurtCreature(state, side, uid, amount, sourceCreature = null) {
  const c = findCreature(state, side, uid);
  if (!c || amount <= 0) return;
  c.hp -= amount;
  if (sourceCreature?.keywords.includes('venom') && amount > 0) c.hp = Math.min(c.hp, 0);
  emit(state, { type: 'hurt', side, uid, amount, hpLeft: c.hp });
}

function drainHeal(state, side, amount) {
  const s = state[side];
  const healed = Math.min(amount, s.maxHp - s.hp);
  if (healed > 0) { s.hp += healed; emit(state, { type: 'heal', side, amount: healed }); }
}

function damageHero(state, side, amount, why) {
  state[side].hp -= amount;
  emit(state, { type: 'heroHurt', side, amount, why, hpLeft: state[side].hp });
}

function sweepDead(state) {
  for (const side of ['player', 'warden']) {
    const dead = state[side].board.filter((c) => c.hp <= 0);
    for (const c of dead) {
      emit(state, { type: 'death', side, uid: c.uid, cardId: c.cardId });
      if (side === 'player') state.stats.creaturesLost += 1;
    }
    state[side].board = state[side].board.filter((c) => c.hp > 0);
  }
}

export function checkWinner(state) {
  if (state.winner) return state.winner;
  if (state.warden.hp <= 0 && state.player.hp > 0) state.winner = 'player';
  else if (state.player.hp <= 0) state.winner = 'warden';
  if (state.winner) {
    state.phase = 'over';
    emit(state, { type: 'gameOver', winner: state.winner });
  }
  return state.winner;
}

export function endTurn(state) {
  if (state.winner) return;
  startTurn(state, other(state.active));
}

// ---- The Ash Warden -------------------------------------------------------
// Reads the board like a player: takes lethal, removes big threats with spells,
// trades up when it can, otherwise sends everything at your face. Guard walls
// and venom sprites are exactly the counterplay it has to chew through.

function creatureValue(c) {
  let v = c.atk * 2 + c.hp;
  if (c.keywords.includes('guard')) v += 3;
  if (c.keywords.includes('venom')) v += 4;
  if (c.keywords.includes('drain')) v += 2;
  if (c.keywords.includes('rush')) v += 1;
  return v;
}

export function wardenTakeTurn(state) {
  const me = state.warden;
  const foe = state.player;

  // 1. Spells: finish the hero, else remove the scariest creature it can kill.
  for (let guard = 0; guard < 12; guard++) {
    const idx = me.hand.findIndex((id) => {
      const card = cardById(id);
      return card.kind === 'spell' && card.cost <= me.ember;
    });
    if (idx === -1) break;
    const card = cardById(me.hand[idx]);
    if (card.target === 'any' && card.damage) {
      if (card.damage >= foe.hp) { playCard(state, 'warden', idx, { side: 'player', hero: true }); }
      else {
        const killable = foe.board.filter((c) => c.hp <= card.damage)
          .sort((a, b) => creatureValue(b) - creatureValue(a))[0];
        const bigThreat = foe.board.filter((c) => creatureValue(c) >= 11)
          .sort((a, b) => creatureValue(b) - creatureValue(a))[0];
        if (killable && creatureValue(killable) >= 7) playCard(state, 'warden', idx, { side: 'player', uid: killable.uid });
        else if (bigThreat) playCard(state, 'warden', idx, { side: 'player', uid: bigThreat.uid });
        else if (foe.hp <= 10) playCard(state, 'warden', idx, { side: 'player', hero: true });
        else break;
      }
    } else if (card.heal && me.hp > me.maxHp - 3 && !card.draw) break;
    else playCard(state, 'warden', idx, null);
    if (state.winner) return;
  }

  // 2. Creatures: biggest affordable first, keep a guard up when behind.
  for (let guard = 0; guard < 12; guard++) {
    const options = me.hand
      .map((id, i) => ({ card: cardById(id), i }))
      .filter(({ card }) => card.kind === 'creature' && card.cost <= me.ember && me.board.length < MAX_BOARD)
      .sort((a, b) => (b.card.atk + b.card.hp) - (a.card.atk + a.card.hp));
    if (!options.length) break;
    playCard(state, 'warden', options[0].i, null);
  }

  // 3. Attacks: lethal first, then favourable trades, then face.
  for (let guard = 0; guard < 12; guard++) {
    const ready = me.board.filter((c) => c.ready && c.atk > 0);
    if (!ready.length || state.winner) break;
    const targets = attackTargets(state, 'warden');
    const faceOpen = targets.some((t) => t.hero);
    const totalAtk = ready.reduce((sum, c) => sum + c.atk, 0);
    let acted = false;

    if (faceOpen && totalAtk >= foe.hp) {
      attack(state, 'warden', ready[0].uid, { side: 'player', hero: true });
      acted = true;
    } else {
      // Best trade: kill something worth more than the attacker, and live if possible.
      let best = null;
      for (const c of ready) {
        for (const t of targets) {
          if (t.hero) continue;
          const def = findCreature(state, 'player', t.uid);
          if (!def) continue;
          const kills = c.atk >= def.hp || c.keywords.includes('venom');
          const dies = def.atk >= c.hp || def.keywords.includes('venom');
          if (!kills) continue;
          const score = creatureValue(def) - (dies ? creatureValue(c) : 0);
          if (!best || score > best.score) best = { c, t, score };
        }
      }
      if (best && best.score > 0) {
        attack(state, 'warden', best.c.uid, best.t);
        acted = true;
      } else if (faceOpen) {
        // Pressure the face with the biggest ready creature; keep small ones for trades.
        const biggest = [...ready].sort((a, b) => b.atk - a.atk)[0];
        attack(state, 'warden', biggest.uid, { side: 'player', hero: true });
        acted = true;
      } else {
        // Walled by guards: hit the guard we can kill, else the weakest guard.
        const guardTargets = targets.map((t) => ({ t, def: findCreature(state, 'player', t.uid) })).filter((x) => x.def);
        const killable = guardTargets.filter(({ def }) => ready.some((c) => c.atk >= def.hp || c.keywords.includes('venom')));
        const pick = (killable[0] || guardTargets.sort((a, b) => a.def.hp - b.def.hp)[0]);
        if (pick) {
          const attacker = [...ready].sort((a, b) => b.atk - a.atk)[0];
          attack(state, 'warden', attacker.uid, pick.t);
          acted = true;
        }
      }
    }
    if (!acted) break;
  }
}
