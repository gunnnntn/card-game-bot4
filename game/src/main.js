'use strict';
/* Ember Ledger — game state, turn flow, combat and input.
   Turn shape: you play ≤2 cards → your lanes strike → the Auditor plays
   ≤2 cards (explaining itself) → its lanes strike → next round, more energy. */
window.EL = window.EL || {};

/* Echo reads the neighbouring lane; everything else uses printed ATK. */
EL.effectiveAtk = function (state, side, lane) {
  const card = state.board[side][lane];
  if (!card) return 0;
  if (card.ability === 'echo') {
    const other = state.board[side][1 - lane];
    if (other && other.ability !== 'echo') return Math.max(card.atk, other.atk);
  }
  return card.atk;
};

EL.game = (function () {
  const SHOT = new URLSearchParams(location.search).get('shot');
  let state = null;
  const ui = { selected: null, phase: 'title' };
  const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, SHOT ? 0 : ms); }); };

  function freshState() {
    return {
      round: 1, meHp: 30, aiHp: 30, meEmber: 0, aiEmber: 0,
      energy: 3, energyMax: 3, surgeNext: 0, aiSurgeNext: 0,
      hand: [], aiHand: [], deck: EL.buildDeck(), aiDeck: EL.buildDeck(),
      board: { me: [null, null], ai: [null, null] },
      playedThisTurn: 0,
      log: 'Your move. Play up to 2 cards, then END TURN to strike.'
    };
  }

  function draw(hand, deck, n) {
    for (let i = 0; i < n && hand.length < 7; i++) {
      if (!deck.length) deck.push.apply(deck, EL.buildDeck());
      hand.push(deck.pop());
    }
  }

  function render() { EL.board.render(state, ui); }

  function slotEl(side, lane) {
    return document.querySelector('.slot[data-side="' + side + '"][data-lane="' + lane + '"]');
  }
  function heroEl(side) { return document.getElementById(side === 'ai' ? 'aiInfo' : 'meInfo'); }

  /* ---------- playing a card ---------- */
  function pickCard(i) {
    if (ui.phase !== 'play') return;
    const card = state.hand[i];
    if (!card) return;
    if (card.cost > state.energy || state.playedThisTurn >= 2) {
      EL.fx.sfx.click();
      state.log = card.cost > state.energy
        ? 'Not enough energy for ' + card.name + ' (costs ' + card.cost + ').'
        : 'Two cards played — that is the turn limit. END TURN to strike.';
      render();
      return;
    }
    ui.selected = (ui.selected === i ? null : i);
    EL.fx.sfx.pick();
    if (ui.selected != null) {
      state.log = card.name + ' selected — choose the LEFT (Q) or RIGHT (W) lane.';
    }
    render();
  }

  function playToLane(lane) {
    if (ui.phase !== 'play' || ui.selected == null) return false;
    if (state.board.me[lane]) {
      state.log = 'That lane is occupied. Cards stay until they fall.';
      render();
      return false;
    }
    const card = state.hand.splice(ui.selected, 1)[0];
    ui.selected = null;
    state.energy -= card.cost;
    state.playedThisTurn++;
    state.board.me[lane] = card;
    EL.fx.sfx.play();
    applyOnPlay('me', card, lane);
    render();
    const el = slotEl('me', lane).querySelector('.card');
    if (el) el.classList.add('justPlayed');
    return true;
  }

  /* On-play abilities shared by both sides. */
  function applyOnPlay(side, card, lane) {
    const foeSide = side === 'me' ? 'ai' : 'me';
    if (card.ability === 'surge') {
      if (side === 'me') state.surgeNext++; else state.aiSurgeNext++;
      state.log = card.name + ' banks +1 energy for next round.';
    }
    if (card.ability === 'banish') {
      const targets = state.board[foeSide].filter(Boolean);
      if (targets.length) {
        targets.sort(function (a, b) { return a.cost - b.cost; });
        const victim = targets[0];
        const vLane = state.board[foeSide].indexOf(victim);
        EL.fx.floater(slotEl(foeSide, vLane), 'BANISHED', 'banishFloat');
        state.board[foeSide][vLane] = null;
        EL.fx.sfx.banish();
        state.log = card.name + ' banishes ' + victim.name + ' from the ledger!';
      }
    }
    if (card.ability === 'echo') {
      state.log = card.name + ' echoes the other lane — ATK ' +
        EL.effectiveAtk(state, side, lane) + '.';
    }
  }

  /* ---------- combat ---------- */
  async function strike(side) {
    const foeSide = side === 'me' ? 'ai' : 'me';
    for (let lane = 0; lane < 2; lane++) {
      const card = state.board[side][lane];
      if (!card || state.meHp <= 0 || state.aiHp <= 0) continue;
      const atk = EL.effectiveAtk(state, side, lane);
      const target = state.board[foeSide][lane];
      const fromEl = slotEl(side, lane).querySelector('.card');
      if (fromEl) fromEl.classList.add('lunging');
      await sleep(260);
      if (target) {
        if (target.shieldUp && card.ability !== 'pierce') {
          target.shieldUp = false;
          EL.fx.sfx.block();
          EL.fx.floater(slotEl(foeSide, lane), 'BLOCKED', 'blockFloat');
          state.log = target.name + "'s Shield blocks " + card.name + '!';
        } else {
          const excess = atk - target.hp;
          target.hp -= atk;
          EL.fx.sfx.hit();
          EL.fx.floater(slotEl(foeSide, lane), '-' + atk, 'dmgFloat');
          if (card.ability === 'pierce' && excess > 0) {
            hurtHero(foeSide, excess, card.name + ' pierces through for ' + excess + '!');
          } else {
            state.log = card.name + ' hits ' + target.name + ' for ' + atk + '.';
          }
          if (target.hp <= 0) {
            state.board[foeSide][lane] = null;
            state.log = target.name + ' is struck from the ledger!';
          }
        }
      } else {
        hurtHero(foeSide, atk, card.name + ' strikes the ' +
          (foeSide === 'ai' ? 'Auditor' : 'hero') + ' for ' + atk + '!');
      }
      if (card.ability === 'drain') {
        if (side === 'me') state.meHp = Math.min(30, state.meHp + 2);
        else state.aiHp = Math.min(30, state.aiHp + 2);
        EL.fx.sfx.heal();
        EL.fx.floater(heroEl(side), '+2 ♥', 'healFloat');
      }
      render();
      await sleep(340);
    }
  }

  function hurtHero(side, dmg, message) {
    if (side === 'ai') { state.aiHp -= dmg; state.meEmber += dmg; }
    else { state.meHp -= dmg; state.aiEmber += dmg; }
    state.log = message;
    EL.fx.sfx.hurt();
    EL.fx.shake();
    EL.fx.floater(heroEl(side), '-' + dmg + ' ♥', 'heroFloat');
  }

  function checkEnd() {
    if (state.aiHp <= 0 || state.meHp <= 0) {
      ui.phase = 'over';
      const won = state.aiHp <= 0 && state.meHp > 0;
      render();
      if (won) EL.fx.sfx.win(); else EL.fx.sfx.lose();
      setTimeout(function () { EL.board.showEnd(won, state); }, SHOT ? 0 : 650);
      return true;
    }
    return false;
  }

  /* ---------- turn flow ---------- */
  async function endTurn() {
    if (ui.phase !== 'play') return;
    ui.phase = 'combat';
    ui.selected = null;
    render();
    await strike('me');
    if (checkEnd()) return;

    /* The Auditor's turn: plan, announce, play, strike. */
    ui.phase = 'ai';
    const aiEnergy = Math.min(8, 2 + state.round) + state.aiSurgeNext;
    state.aiSurgeNext = 0;
    const plays = EL.ai.planTurn(state, aiEnergy, 2);
    if (!plays.length) state.log = 'The Auditor studies the page… and passes.';
    render();
    await sleep(500);
    for (const play of plays) {
      state.aiHand.splice(state.aiHand.indexOf(play.card), 1);
      state.board.ai[play.lane] = play.card;
      state.log = play.why;
      EL.fx.sfx.play();
      applyOnPlay('ai', play.card, play.lane);
      if (play.card.ability !== 'banish' && play.card.ability !== 'surge') {
        state.log = play.why;
      }
      render();
      const el = slotEl('ai', play.lane).querySelector('.card');
      if (el) el.classList.add('justPlayed');
      await sleep(750);
    }
    await strike('ai');
    if (checkEnd()) return;

    /* Next round: energy grows, hands refill a little, ledger fatigue late. */
    state.round++;
    state.energyMax = Math.min(8, 2 + state.round) + state.surgeNext;
    state.energy = state.energyMax;
    state.surgeNext = 0;
    state.playedThisTurn = 0;
    draw(state.hand, state.deck, 2);
    draw(state.aiHand, state.aiDeck, 2);
    if (state.round > 14) {
      state.meHp -= 2; state.aiHp -= 2;
      state.log = 'The ledger is closing — both heroes burn for 2!';
      if (checkEnd()) return;
    } else {
      state.log = 'Round ' + state.round + ' — energy ' + state.energy +
        '. The Auditor is watching your lanes.';
    }
    ui.phase = 'play';
    render();
  }

  /* Opening hands must contain real choices, not five unaffordable cards. */
  function ensurePlayable(hand, deck) {
    let cheap = hand.filter(function (c) { return c.cost <= 3; }).length;
    for (let i = 0; i < hand.length && cheap < 2; i++) {
      if (hand[i].cost <= 3) continue;
      const j = deck.findIndex(function (c) { return c.cost <= 2; });
      if (j < 0) break;
      const t = hand[i]; hand[i] = deck[j]; deck[j] = t;
      cheap++;
    }
  }

  function startDuel() {
    state = freshState();
    draw(state.hand, state.deck, 5);
    draw(state.aiHand, state.aiDeck, 5);
    ensurePlayable(state.hand, state.deck);
    ensurePlayable(state.aiHand, state.aiDeck);
    ui.phase = 'play';
    ui.selected = null;
    EL.board.hideOverlay();
    EL.fx.sfx.click();
    render();
  }

  /* ---------- deterministic screenshot poses (real game state) ---------- */
  function pose(kind) {
    state = freshState();
    state.round = 4;
    state.meHp = 24; state.aiHp = 19;
    state.meEmber = 11; state.aiEmber = 6;
    state.energy = 5; state.energyMax = 6;
    state.playedThisTurn = 1;
    state.hand = ['ember-knight', 'tide-warden', 'mirror-vine', 'sap-thief', 'eclipse-herald']
      .map(EL.instantiate);
    state.aiHand = ['void-acolyte', 'ash-duelist', 'briar-matriarch', 'spark-ledger', 'undertow']
      .map(EL.instantiate);
    state.board.me[0] = EL.instantiate('ash-duelist');
    state.board.me[1] = EL.instantiate('briar-matriarch');
    state.board.ai[0] = EL.instantiate('void-acolyte');
    state.board.ai[1] = EL.instantiate('tide-warden');
    state.board.ai[1].hp = 3;
    state.log = 'Auditor plays Tide Warden to block your Briar Matriarch (right lane).';
    ui.phase = 'play';
    ui.selected = null;
    render();
    if (kind === 'title') { ui.phase = 'title'; EL.board.showTitle(); }
    if (kind === 'win') {
      state.aiHp = 0; state.meEmber = 31; state.round = 7;
      ui.phase = 'over'; render(); EL.board.showEnd(true, state);
    }
    if (kind === 'loss') {
      state.meHp = 0; state.aiEmber = 30; state.round = 8;
      ui.phase = 'over'; render(); EL.board.showEnd(false, state);
    }
  }

  /* ---------- input ---------- */
  function bindInput() {
    document.querySelectorAll('.slot.mine').forEach(function (slot) {
      slot.addEventListener('click', function () { playToLane(Number(slot.dataset.lane)); });
    });
    document.getElementById('endBtn').addEventListener('click', endTurn);
    document.getElementById('muteBtn').addEventListener('click', toggleMute);
    document.addEventListener('keydown', function (ev) {
      const k = ev.key.toLowerCase();
      if (k === 'm') { toggleMute(); return; }
      if (ui.phase === 'title' && (k === 'enter' || k === ' ')) { startDuel(); return; }
      if (ui.phase !== 'play') return;
      if (k === 'escape') { ui.selected = null; render(); }
      else if (k >= '1' && k <= '5') pickCard(Number(k) - 1);
      else if (k === 'q') playToLane(0);
      else if (k === 'w') playToLane(1);
      else if (k === 'enter') endTurn();
    });
  }

  function toggleMute() {
    const muted = EL.fx.toggleMute();
    document.getElementById('muteBtn').textContent = muted ? 'SOUND OFF' : 'SOUND ON';
  }

  function boot() {
    bindInput();
    if (SHOT) {
      document.body.classList.add('shot');
      pose(SHOT);
    } else {
      state = freshState();
      draw(state.hand, state.deck, 5);
      draw(state.aiHand, state.aiDeck, 5);
      state.board.me[0] = EL.instantiate('cinder-squire');
      state.board.ai[1] = EL.instantiate('void-acolyte');
      render();
      EL.board.showTitle();
    }
    /* Tiny handle for automated playtests. */
    window.__emberLedger = {
      state: function () { return state; },
      phase: function () { return ui.phase; },
      start: startDuel, pick: pickCard, play: playToLane, end: endTurn
    };
  }

  document.addEventListener('DOMContentLoaded', boot);
  return { pickCard: pickCard, startDuel: startDuel };
})();
