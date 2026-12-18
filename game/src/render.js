// Rendering: turns game state into the table you see — heroes, hands, boards, overlays.
// Pure string building; main.js owns input, timing and sound.
import { TRIBES, cardById } from './cards.js';
import { cardArt, heroPortrait, tribeGlyph } from './art.js';
import { attackTargets, canAttack, canPlay, MAX_BOARD } from './rules.js';

const esc = (s) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const tribeVars = (card) => {
  const t = TRIBES[card.tribe];
  return `--tribe:${t.color};--deep:${t.deep};--soft:${t.soft}`;
};

// A full hand card: cost orb, name banner, art, rules text, attack/health gems.
export function handCardHtml(card, classes = '', attrs = '', style = '') {
  const gems = card.kind === 'creature'
    ? `<div class="gem atk" title="Attack"><span>${card.atk}</span><small>ATK</small></div><div class="gem hp" title="Health"><span>${card.hp}</span><small>♥ HP</small></div>`
    : `<div class="spell-mark">✦ SPELL ✦</div>`;
  return `<div class="card ${classes}" style="${tribeVars(card)};${style}" ${attrs} role="button" aria-label="${esc(card.name)}, cost ${card.cost}. ${esc(card.text)}">
    <div class="banner">${esc(card.name)}</div>
    <div class="cost-orb">${card.cost}${tribeGlyph(card.tribe, 17)}</div>
    <div class="art">${cardArt(card)}</div>
    <div class="rules">${esc(card.text)}</div>
    <div class="tribe-tag">${TRIBES[card.tribe].label}</div>${gems}</div>`;
}

// A creature standing on the board: name, art, keyword chips, live attack/health gems.
export function boardCreatureHtml(state, side, creature, ui) {
  const card = cardById(creature.cardId);
  const classes = ['mini'];
  if (creature.keywords.includes('guard')) classes.push('guard-frame');
  if (side === 'player' && canAttack(state, 'player', creature.uid) && !ui.selectedSpell) classes.push('ready');
  else if (!creature.ready && creature.justPlayed) classes.push('sleeping');
  else if (!creature.ready) classes.push('exhausted');
  if (ui.selectedAttacker === creature.uid) classes.push('selected');
  if (isLegalTarget(state, ui, side, creature.uid)) classes.push('targetable');
  if (ui.flashUids.has(creature.uid)) classes.push('flash');
  if (ui.kbFocus?.zone === 'board' && ui.kbFocus.uid === creature.uid) classes.push('kb-focus');
  const chips = creature.keywords.map((k) => `<span class="chip">${k.toUpperCase()}</span>`).join('');
  const hurt = creature.hp < creature.maxHp ? ' hurt' : '';
  return `<div class="${classes.join(' ')}" style="${tribeVars(card)}" data-uid="${creature.uid}" data-side="${side}"
      role="button" aria-label="${esc(card.name)}, attack ${creature.atk}, health ${creature.hp}">
    <div class="banner">${esc(card.name)}</div>
    <div class="art">${cardArt(card)}</div>
    <div class="chips">${chips}</div>
    <div class="gem atk"><span>${creature.atk}</span><small>ATK</small></div><div class="gem hp${hurt}"><span>${creature.hp}</span><small>♥ HP</small></div></div>`;
}

function isLegalTarget(state, ui, side, uid) {
  if (ui.selectedAttacker) {
    return attackTargets(state, 'player').some((t) => t.side === side && t.uid === uid);
  }
  if (ui.selectedSpell !== null && ui.selectedSpell !== undefined) return true; // spells may hit anyone
  return false;
}

function heroHtml(state, side, ui) {
  const s = state[side];
  const who = side === 'player' ? 'player' : 'warden';
  const name = side === 'player' ? 'You · Ember Knight' : 'The Ash Warden';
  const sub = side === 'player' ? 'Keep the ember alive' : 'It wants the light out';
  const targetable = (ui.selectedAttacker && attackTargets(state, 'player').some((t) => t.hero && t.side === side))
    || (ui.selectedSpell !== null && ui.selectedSpell !== undefined);
  const classes = ['hero', targetable ? 'targetable' : '', ui.flashHeroes.has(side) ? 'flash' : ''].join(' ');
  const pips = side === 'warden'
    ? `<div class="ember-pips">${Array.from({ length: s.maxEmber }, (_, i) => `<span class="pip ${i < s.ember ? 'lit' : ''}"></span>`).join('')}</div>`
    : '';
  return `<div class="${classes}" data-hero="${side}" role="button" aria-label="${name}, ${s.hp} health">
    <div class="portrait">${heroPortrait(who)}</div>
    <div><div class="hero-name">${name}</div><div class="hero-sub">${sub}</div>${pips}</div>
    <div class="hp-orb">${s.hp}</div></div>`;
}

function boardRowHtml(state, side, ui) {
  const cells = state[side].board.map((c) => boardCreatureHtml(state, side, c, ui));
  while (cells.length < MAX_BOARD) cells.push('<div class="board-slot"></div>');
  return cells.join('');
}

function playerHandHtml(state, ui) {
  const n = state.player.hand.length;
  return state.player.hand.map((id, i) => {
    const card = cardById(id);
    const playable = canPlay(state, 'player', i) && state.phase === 'play';
    const tilt = (i - (n - 1) / 2) * 3.4;
    const lift = Math.abs(i - (n - 1) / 2) * 7;
    const classes = [playable ? 'playable' : 'unplayable',
      ui.selectedSpell === i ? 'selected' : '',
      ui.kbFocus?.zone === 'hand' && ui.kbFocus.index === i ? 'kb-focus' : ''].join(' ');
    return handCardHtml(card, classes, `data-hand="${i}"`,
      `transform:rotate(${tilt}deg) translateY(${lift}px);animation-delay:${i * 70}ms;z-index:${i + 1}`);
  }).join('');
}

function wardenHandHtml(state) {
  const n = state.warden.hand.length;
  return Array.from({ length: n }, (_, i) => {
    const tilt = (i - (n - 1) / 2) * 5;
    return `<div class="card-back" style="transform:rotate(${tilt}deg) translateY(${Math.abs(i - (n - 1) / 2) * 4}px)">✦</div>`;
  }).join('');
}

function emberPipsHtml(state) {
  const s = state.player;
  const pips = Array.from({ length: Math.max(s.maxEmber, 1) }, (_, i) =>
    `<span class="pip ${i < s.ember ? 'lit' : ''}"></span>`).join('');
  return `<div class="deck-info"><div class="big">🔥 ${s.ember}<span style="color:#cfc4e8;font-size:20px">/${s.maxEmber}</span></div>
    <div class="ember-pips" style="justify-content:center">${pips}</div>
    <div class="small">EMBER · DECK ${s.deck.length}</div></div>`;
}

// The whole table, mid-duel.
export function tableHtml(state, ui) {
  const yourTurn = state.active === 'player' && state.phase === 'play' && !state.winner;
  const anyReady = state.player.board.some((c) => canAttack(state, 'player', c.uid));
  const anyPlayable = state.player.hand.some((_, i) => canPlay(state, 'player', i));
  const endGlow = yourTurn && !anyReady && !anyPlayable ? ' glow' : '';
  return `
  <div class="row" id="warden-row">
    ${heroHtml(state, 'warden', ui)}
    <div id="warden-hand" aria-label="The Ash Warden holds ${state.warden.hand.length} cards">${wardenHandHtml(state)}</div>
    <div class="deck-info"><div class="big">🂠 ${state.warden.deck.length}</div><div class="small">WARDEN DECK</div>
      <div class="small" style="margin-top:3px">HAND ${state.warden.hand.length}</div></div>
  </div>
  <div class="row" id="warden-board">${boardRowHtml(state, 'warden', ui)}</div>
  <div class="row" id="mid-row">
    <button class="btn ghost" id="help-btn">? How to play</button>
    <div id="message">${ui.message}</div>
    <div class="turn-tag">TURN <b>${Math.max(state.turn, 1)}</b></div>
  </div>
  <div class="row" id="player-board">${boardRowHtml(state, 'player', ui)}</div>
  <div class="row" id="player-row">
    ${heroHtml(state, 'player', ui)}
    <div id="hand">${playerHandHtml(state, ui)}</div>
    <div class="side-stack">
      <button class="btn${endGlow}" id="end-turn" ${yourTurn ? '' : 'disabled'}>${yourTurn ? 'End Turn ▶' : 'Warden…'}</button>
      ${emberPipsHtml(state)}
    </div>
  </div>`;
}

const fanCards = (ids) => ids.map((id, i) => {
  const tilt = (i - (ids.length - 1) / 2) * 7;
  return handCardHtml(cardById(id), '', '', `transform:rotate(${tilt}deg) translateY(${Math.abs(i - (ids.length - 1) / 2) * 10}px);z-index:${i + 1}`);
}).join('');

// Title screen: the name in fire, a fan of real cards, the duel in three beats.
export function titleHtml() {
  return `<div class="overlay" id="title-screen">
    <div class="game-title">EMBERFALL</div>
    <div class="tagline">A card duel against <b>The Ash Warden</b>. Spend ember, summon beasts,
      break its guard — and bring its <b>24 ♥</b> to zero before yours goes dark.</div>
    <div class="title-fan">${fanCards(['pyre-phoenix', 'elder-treant', 'deep-leviathan', 'thunder-roc', 'magma-golem'])}</div>
    <button class="btn big-btn" id="play-btn">▶ &nbsp;Start the Duel</button>
    <div class="keys-hint">Mouse: click a glowing card, then click a target &nbsp;·&nbsp;
      Keys: <b>1–7</b> play card &nbsp;<b>← →</b> choose &nbsp;<b>Enter</b> confirm &nbsp;<b>E</b> end turn &nbsp;<b>M</b> mute</div>
  </div>`;
}

export function helpHtml() {
  return `<div class="overlay" id="help-screen">
    <div class="game-title" style="font-size:64px">HOW TO PLAY</div>
    <div class="howto">
      <div><b>🔥 Ember</b>Your ember grows by 1 each turn (up to 8) and refills. Cards cost ember — the orange orb.</div>
      <div><b>✕ Fight</b>Click a glowing creature, then a red-ringed target. Creatures wait a turn unless they have RUSH.</div>
      <div><b>🛡 Keywords</b>GUARD must be attacked first. VENOM destroys what it wounds. DRAIN heals your hero.</div>
    </div>
    <div class="howto">
      <div><b>✦ Spells</b>Click a spell, then click any creature or hero to aim it. Some draw cards or heal you.</div>
      <div><b>🂠 Deck</b>24 cards each. Run out and fatigue burns you for more every turn — finish the duel first.</div>
      <div><b>♥ Win</b>Drop the Ash Warden to 0 ♥. Watch its hand: it trades up, removes threats, and hunts lethal.</div>
    </div>
    <button class="btn big-btn" id="close-help">Back to the Duel</button>
  </div>`;
}

export function endHtml(state, won) {
  const s = state.stats;
  const title = won ? 'VICTORY!' : 'DEFEAT';
  const line = won
    ? 'The ember flares back to life. The Ash Warden bows, and the table is yours.'
    : 'The last ember gutters out. The Ash Warden keeps the dark — this time.';
  return `<div class="overlay" id="end-screen">
    <div class="game-title${won ? '' : ' loss'}">${title}</div>
    <div class="tagline">${line}</div>
    <div class="stats-line">Turns <b>${state.turn}</b> &nbsp;·&nbsp; Cards played <b>${s.played}</b>
      &nbsp;·&nbsp; Damage dealt <b>${s.damageDealt}</b> &nbsp;·&nbsp; Final ♥ <b>${Math.max(state.player.hp, 0)} — ${Math.max(state.warden.hp, 0)}</b></div>
    <div class="title-fan">${fanCards(won ? ['pyre-phoenix', 'ash-fox', 'cinder-imp'] : ['static-wraith', 'volt-bat', 'gale-owl'])}</div>
    <button class="btn big-btn" id="again-btn">↻ &nbsp;Duel Again</button>
    <div class="keys-hint">Press <b>R</b> or <b>Enter</b> to play again</div>
  </div>`;
}

// One render entry point: table underneath, screen overlay on top.
export function renderStage(state, ui) {
  let html = tableHtml(state, ui);
  if (ui.screen === 'title') html += titleHtml();
  else if (ui.screen === 'help') html += helpHtml();
  else if (ui.screen === 'win') html += endHtml(state, true);
  else if (ui.screen === 'loss') html += endHtml(state, false);
  return html;
}
