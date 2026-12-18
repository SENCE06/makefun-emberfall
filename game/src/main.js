// EMBERFALL entry point: input (mouse + keyboard), turn flow, synthesized sound,
// and the ?shot= staging the maker uses to photograph real game states for screenshots.
import { cardById } from './cards.js';
import {
  attack, attackTargets, canAttack, canPlay, endTurn, findCreature, newGame,
  playCard, startTurn, wardenTakeTurn,
} from './rules.js';
import { renderStage } from './render.js';

const stage = document.getElementById('stage');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);

let state = newGame(Number(params.get('seed')) || undefined);
let ui = freshUi();
let busy = false;
let muted = false;
let audio = null;

function freshUi() {
  return {
    screen: 'title', message: '', selectedAttacker: null, selectedSpell: null,
    kbFocus: null, flashUids: new Set(), flashHeroes: new Set(),
  };
}

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

// A few drifting embers over the felt.
for (let i = 0; i < 26; i++) {
  const dot = document.createElement('div');
  dot.className = 'ember-dot';
  const size = 3 + Math.random() * 5;
  dot.style.cssText = `left:${Math.random() * 1260}px;top:${120 + Math.random() * 560}px;width:${size}px;height:${size}px;animation-delay:${-Math.random() * 7}s`;
  stage.appendChild(dot);
}

function draw() {
  const dots = [...stage.querySelectorAll('.ember-dot')];
  stage.innerHTML = renderStage(state, ui);
  for (const d of dots) stage.appendChild(d);
  status.textContent = ui.message.replace(/<[^>]+>/g, '');
}

function say(html) { ui.message = html; }

// ---- sound: tiny synthesized blips, no audio files -------------------------
function beep(freq, dur = 0.09, type = 'triangle', gain = 0.05, slide = 0) {
  if (muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audio.currentTime);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), audio.currentTime + dur);
    amp.gain.setValueAtTime(gain, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    osc.connect(amp).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + dur);
  } catch { /* sound is decoration; never break the game for it */ }
}
const sounds = {
  play: () => { beep(392, 0.1); setTimeout(() => beep(587, 0.12), 70); },
  attack: () => beep(180, 0.16, 'sawtooth', 0.045, -110),
  hurt: () => beep(110, 0.2, 'square', 0.04, -50),
  heal: () => { beep(523, 0.1); setTimeout(() => beep(784, 0.14), 80); },
  turn: () => beep(330, 0.08),
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.22), i * 130)),
  loss: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => beep(f, 0.26, 'sine'), i * 160)),
};

// ---- floating combat numbers ------------------------------------------------
function floatOver(selector, text, kind = '') {
  const el = stage.querySelector(selector);
  if (!el) return;
  const stageRect = stage.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const scale = stageRect.width / 1280;
  const floater = document.createElement('div');
  floater.className = `floater ${kind}`;
  floater.textContent = text;
  floater.style.left = `${(r.left + r.width / 2 - stageRect.left) / scale}px`;
  floater.style.top = `${(r.top - stageRect.top) / scale - 6}px`;
  stage.appendChild(floater);
  setTimeout(() => floater.remove(), 1100);
}

// Replay the events a rules call just logged: flashes, floaters, shake, sound.
function presentEvents(fromIndex) {
  const events = state.log.slice(fromIndex);
  ui.flashUids = new Set(events.filter((e) => e.type === 'hurt').map((e) => e.uid));
  ui.flashHeroes = new Set(events.filter((e) => e.type === 'heroHurt').map((e) => e.side));
  draw();
  let delay = 0;
  for (const e of events) {
    if (e.type === 'hurt') setTimeout(() => floatOver(`[data-uid="${e.uid}"]`, `-${e.amount}`), delay);
    if (e.type === 'heroHurt') {
      setTimeout(() => floatOver(`[data-hero="${e.side}"]`, `-${e.amount} ♥`), delay);
      if (e.side === 'player') { stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake'); }
    }
    if (e.type === 'heal') setTimeout(() => floatOver(`[data-hero="${e.side}"]`, `+${e.amount} ♥`, 'heal'), delay);
    if (e.type === 'death') setTimeout(() => sounds.hurt(), delay);
    delay += 90;
  }
  setTimeout(() => { ui.flashUids.clear(); ui.flashHeroes.clear(); if (!busy) draw(); }, 620);
}

// ---- game flow ---------------------------------------------------------------
function startGame(seed) {
  state = newGame(seed);
  ui = freshUi();
  ui.screen = 'table';
  state.phase = 'play';
  startTurn(state, 'player');
  say('Your move — click a <b>glowing card</b> to play it. 🔥');
  sounds.turn();
  draw();
}

function finishIfOver() {
  if (!state.winner) return false;
  ui.screen = state.winner === 'player' ? 'win' : 'loss';
  ui.selectedAttacker = null;
  ui.selectedSpell = null;
  say(state.winner === 'player' ? '<b>Victory!</b>' : 'The ember goes dark…');
  draw();
  if (ui.screen === 'win') { sounds.win(); confetti(); } else sounds.loss();
  return true;
}

function confetti() {
  const colors = ['#ffd60a', '#ff8500', '#e8490f', '#2e9e4f', '#1479c9', '#7b3fd4'];
  for (let i = 0; i < 90; i++) {
    const bit = document.createElement('div');
    bit.className = 'confetti';
    bit.style.cssText = `left:${Math.random() * 1270}px;top:-24px;background:${colors[i % colors.length]};` +
      `animation-duration:${1.6 + Math.random() * 1.8}s;animation-delay:${Math.random() * 0.7}s;transform:rotate(${Math.random() * 360}deg)`;
    stage.appendChild(bit);
    setTimeout(() => bit.remove(), 4200);
  }
}

function promptAfterAction() {
  const ready = state.player.board.filter((c) => canAttack(state, 'player', c.uid));
  const playable = state.player.hand.some((_, i) => canPlay(state, 'player', i));
  if (ready.length) say(`<b>${ready.length}</b> creature${ready.length > 1 ? 's' : ''} ready — click one, then a <b>red-ringed</b> target.`);
  else if (playable) say('Play another <b>glowing card</b>, or end your turn.');
  else say('Nothing left to do — <b>End Turn ▶</b>');
}

function tryPlayHand(index) {
  if (busy || ui.screen !== 'table' || state.active !== 'player') return;
  const card = cardById(state.player.hand[index]);
  if (!card) return;
  if (!canPlay(state, 'player', index)) {
    say(card.cost > state.player.ember
      ? `Not enough ember — <b>${card.name}</b> costs 🔥${card.cost}, you have 🔥${state.player.ember}.`
      : 'Your board is full (5 creatures).');
    beep(140, 0.12, 'square', 0.035);
    draw();
    return;
  }
  if (card.kind === 'spell' && card.target === 'any') {
    ui.selectedSpell = ui.selectedSpell === index ? null : index;
    ui.selectedAttacker = null;
    say(ui.selectedSpell === null ? 'Spell put back.' : `Aim <b>${card.name}</b> — click any creature or hero. ✦`);
    draw();
    return;
  }
  const before = state.log.length;
  playCard(state, 'player', index, null);
  ui.selectedSpell = null;
  sounds.play();
  say(`<b>${card.name}</b> ${card.kind === 'creature' ? 'joins your board!' : 'resolves!'}`);
  presentEvents(before);
  if (!finishIfOver()) setTimeout(() => { promptAfterAction(); draw(); }, 650);
}

function tryTarget(target) {
  if (busy || ui.screen !== 'table') return;
  if (ui.selectedSpell !== null) {
    const card = cardById(state.player.hand[ui.selectedSpell]);
    const before = state.log.length;
    if (playCard(state, 'player', ui.selectedSpell, target)) {
      ui.selectedSpell = null;
      sounds.attack();
      say(`<b>${card.name}</b> strikes! ✦`);
      presentEvents(before);
      if (!finishIfOver()) setTimeout(() => { promptAfterAction(); draw(); }, 650);
    }
    return;
  }
  if (ui.selectedAttacker) {
    const attacker = findCreature(state, 'player', ui.selectedAttacker);
    const before = state.log.length;
    if (attack(state, 'player', ui.selectedAttacker, target)) {
      ui.selectedAttacker = null;
      sounds.attack();
      say(`<b>${cardById(attacker.cardId).name}</b> attacks!`);
      presentEvents(before);
      if (!finishIfOver()) setTimeout(() => { promptAfterAction(); draw(); }, 650);
    } else {
      const guards = state.warden.board.filter((c) => c.keywords.includes('guard'));
      say(guards.length ? '🛡 <b>GUARD</b> in the way — you must attack the guard first!' : 'That target cannot be attacked.');
      beep(140, 0.12, 'square', 0.035);
      draw();
    }
  }
}

function trySelectAttacker(uid) {
  if (busy || ui.screen !== 'table' || state.active !== 'player') return;
  const creature = findCreature(state, 'player', uid);
  if (!creature) return;
  if (ui.selectedSpell !== null) { tryTarget({ side: 'player', uid }); return; }
  if (!canAttack(state, 'player', uid)) {
    say(creature.justPlayed
      ? `<b>${cardById(creature.cardId).name}</b> just landed — it attacks next turn (RUSH creatures strike at once).`
      : `<b>${cardById(creature.cardId).name}</b> has already attacked this turn.`);
    draw();
    return;
  }
  ui.selectedAttacker = ui.selectedAttacker === uid ? null : uid;
  if (ui.selectedAttacker) {
    const targets = attackTargets(state, 'player');
    const face = targets.some((t) => t.hero);
    say(`<b>${cardById(creature.cardId).name}</b> (${creature.atk} ATK) — pick a red-ringed target${face ? ', or go for the Warden\'s ♥' : ' (GUARD blocks the way)'}.`);
  } else promptAfterAction();
  beep(440, 0.06);
  draw();
}

function playerEndTurn() {
  if (busy || ui.screen !== 'table' || state.active !== 'player' || state.winner) return;
  busy = true;
  ui.selectedAttacker = null;
  ui.selectedSpell = null;
  say('The <b>Ash Warden</b> stirs… 🌑');
  sounds.turn();
  draw();
  setTimeout(() => {
    const before = state.log.length;
    endTurn(state); // warden's turn begins: ember, draw
    wardenTakeTurn(state);
    const wardenEvents = state.log.slice(before);
    const played = wardenEvents.filter((e) => e.type === 'play').map((e) => cardById(e.cardId).name);
    if (!state.winner) endTurn(state); // back to the player
    busy = false;
    presentEvents(before);
    if (finishIfOver()) return;
    say(played.length
      ? `Warden played <b>${played.join(', ')}</b>. Your turn — 🔥${state.player.ember} ember.`
      : `Your turn — 🔥${state.player.ember} ember. Draw and strike!`);
    setTimeout(() => { promptAfterAction(); draw(); }, 1500);
    draw();
  }, 750);
}

// ---- input -------------------------------------------------------------------
stage.addEventListener('click', (event) => {
  const hand = event.target.closest('[data-hand]');
  const mini = event.target.closest('[data-uid]');
  const hero = event.target.closest('[data-hero]');
  if (event.target.id === 'play-btn' || event.target.id === 'again-btn') { startGame(); return; }
  if (event.target.id === 'help-btn') { ui.screen = 'help'; draw(); return; }
  if (event.target.id === 'close-help') { ui.screen = 'table'; draw(); return; }
  if (event.target.id === 'end-turn') { playerEndTurn(); return; }
  if (hand) { tryPlayHand(Number(hand.dataset.hand)); return; }
  if (mini) {
    const side = mini.dataset.side;
    const uid = Number(mini.dataset.uid);
    if (side === 'player' && ui.selectedSpell === null && !ui.selectedAttacker) trySelectAttacker(uid);
    else if (side === 'player' && ui.selectedAttacker) say('Your own creatures are not targets — aim at the <b>Warden\'s</b> side.'), draw();
    else tryTarget({ side, uid });
    return;
  }
  if (hero) tryTarget({ side: hero.dataset.hero, hero: true });
});

function kbCycle(dir) {
  const zones = [];
  state.player.hand.forEach((_, i) => zones.push({ zone: 'hand', index: i }));
  state.player.board.forEach((c) => zones.push({ zone: 'board', uid: c.uid }));
  state.warden.board.forEach((c) => zones.push({ zone: 'foe', uid: c.uid }));
  if (!zones.length) return;
  const at = zones.findIndex((z) => JSON.stringify(z) === JSON.stringify(ui.kbFocus));
  ui.kbFocus = zones[(at + dir + zones.length) % zones.length];
  draw();
}

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { muted = !muted; say(muted ? 'Sound off 🔇' : 'Sound on 🔊'); draw(); return; }
  if (ui.screen === 'title' && (key === 'enter' || key === ' ')) { startGame(); return; }
  if ((ui.screen === 'win' || ui.screen === 'loss') && (key === 'r' || key === 'enter')) { startGame(); return; }
  if (key === 'h') { ui.screen = ui.screen === 'help' ? 'table' : 'help'; draw(); return; }
  if (ui.screen !== 'table') return;
  if (key >= '1' && key <= '7') tryPlayHand(Number(key) - 1);
  else if (key === 'e') playerEndTurn();
  else if (key === 'escape') { ui.selectedAttacker = null; ui.selectedSpell = null; promptAfterAction(); draw(); }
  else if (key === 'arrowright' || key === 'arrowleft') { event.preventDefault(); kbCycle(key === 'arrowright' ? 1 : -1); }
  else if (key === 'enter' && ui.kbFocus) {
    const f = ui.kbFocus;
    if (f.zone === 'hand') tryPlayHand(f.index);
    else if (f.zone === 'board') trySelectAttacker(f.uid);
    else tryTarget({ side: 'warden', uid: f.uid });
  }
});

// ---- screenshot staging -------------------------------------------------------
// ?shot=title|table|win|loss poses a real game state (same renderer, same rules data)
// so the maker can photograph the game itself. Nothing here is reachable in normal play.
function stageShot(kind) {
  state = newGame(20261218);
  ui = freshUi();
  state.phase = 'play';
  const put = (side, cardId, hp, ready, uid) => {
    const card = cardById(cardId);
    state[side].board.push({
      uid, cardId, atk: card.atk, hp, maxHp: card.hp,
      keywords: [...card.keywords], ready, justPlayed: false,
    });
  };
  if (kind === 'title') { ui.screen = 'title'; draw(); return; }
  state.turn = 6;
  state.player.hp = 17;
  state.warden.hp = 14;
  state.player.maxEmber = 6;
  state.player.ember = 5;
  state.warden.maxEmber = 6;
  state.warden.ember = 2;
  state.player.hand = ['falling-star', 'bramble-wolf', 'thorn-sprite', 'second-wind', 'gale-owl'];
  state.warden.hand = ['static-wraith', 'reef-crab', 'kindle-spark', 'volt-bat'];
  put('warden', 'harbor-turtle', 5, false, 901);
  put('warden', 'mist-serpent', 3, false, 902);
  put('warden', 'volt-bat', 2, false, 903);
  put('player', 'ash-fox', 2, true, 904);
  put('player', 'elder-treant', 6, true, 905);
  put('player', 'cinder-imp', 1, true, 906);
  ui.screen = 'table';
  ui.selectedAttacker = 905;
  say('<b>Elder Treant</b> (5 ATK) — pick a red-ringed target. 🛡 GUARD blocks the Warden\'s ♥.');
  if (kind === 'win' || kind === 'loss') {
    state.turn = 9;
    state.stats = { played: 14, damageDealt: 27, creaturesLost: 5 };
    if (kind === 'win') { state.warden.hp = 0; state.player.hp = 9; ui.screen = 'win'; }
    else { state.player.hp = 0; state.warden.hp = 11; ui.screen = 'loss'; }
    ui.selectedAttacker = null;
    say('');
  }
  draw();
}

const shot = params.get('shot');
if (shot) stageShot(shot);
else draw();
