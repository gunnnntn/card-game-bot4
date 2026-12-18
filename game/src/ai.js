'use strict';
/* Ember Ledger — The Auditor: a readable, beatable opponent.
   It blocks your strongest open lane first, attacks empty lanes second,
   and explains every play in one log line so you can plan around it. */
window.EL = window.EL || {};

EL.ai = (function () {

  /* How dangerous is the player's card in a lane right now? */
  function threat(state, lane) {
    const c = state.board.me[lane];
    if (!c) return 0;
    return EL.effectiveAtk(state, 'me', lane) * 2 + (c.ability === 'pierce' ? 3 : 0);
  }

  /* Score one candidate play; higher is better for the Auditor. */
  function scorePlay(state, card, lane) {
    const mine = state.board.ai[lane];
    if (mine) return -Infinity;                 // lane already occupied
    const foe = state.board.me[lane];
    let score = card.atk * 2 + card.def + card.cost;
    if (foe) {
      /* Blocking: worth most against a heavy hitter in an open lane. */
      score += threat(state, lane) * 1.6;
      if (card.def > EL.effectiveAtk(state, 'me', lane)) score += 6;  // survives the hit
      if (card.ability === 'shield') score += 4;
      if (foe.ability === 'pierce' && card.ability === 'shield') score -= 5; // pierce wastes shield
    } else {
      score += card.atk * 2.2;                  // free hero damage next combat
      if (card.ability === 'drain') score += 3;
      if (state.meHp <= 12) score += card.atk * 1.5;   // smells a finish: race the hero
      if (state.aiHp <= 10 && card.ability === 'drain') score += 6; // or claw life back
    }
    if (card.ability === 'banish') {
      const targets = state.board.me.filter(Boolean);
      if (targets.length) score += Math.max.apply(null, targets.map(function (t) { return t.cost; })) * 1.5;
      else score -= 8;                          // don't waste banish on an empty table
    }
    if (card.ability === 'echo') {
      const other = state.board.ai[1 - lane];
      score += other ? other.atk * 1.4 : -4;
    }
    if (card.ability === 'surge') score += 2;
    /* Slight thrift: prefer not to burn the whole hand on turn one. */
    score -= card.cost * 0.35;
    return score;
  }

  function describe(state, card, lane) {
    const laneName = lane === 0 ? 'left' : 'right';
    const foe = state.board.me[lane];
    if (card.ability === 'banish' && state.board.me.some(Boolean)) {
      return 'Auditor plays ' + card.name + ' — banishing your cheapest card.';
    }
    if (foe) return 'Auditor plays ' + card.name + ' to block your ' + foe.name + ' (' + laneName + ' lane).';
    return 'Auditor plays ' + card.name + ' into the open ' + laneName + ' lane — it will hit you.';
  }

  /* Choose up to `maxPlays` plays within `energy`. Returns [{card, lane, why}]
     and applies nothing — main.js executes them so animation/log stay central. */
  function planTurn(state, energy, maxPlays) {
    const plays = [];
    let left = energy;
    const hand = state.aiHand.slice();
    /* Simulate occupancy so the second play sees the first. */
    const simBoard = { me: state.board.me, ai: state.board.ai.slice() };
    const sim = Object.assign({}, state, { board: simBoard });
    for (let n = 0; n < maxPlays; n++) {
      let best = null;
      for (const card of hand) {
        if (card.cost > left) continue;
        for (let lane = 0; lane < 2; lane++) {
          const s = scorePlay(sim, card, lane);
          if (s === -Infinity) continue;
          if (!best || s > best.score) best = { card: card, lane: lane, score: s };
        }
      }
      if (!best) break;
      /* The Auditor holds weak cards back when nothing threatens it. */
      const danger = Math.max(threat(state, 0), threat(state, 1));
      if (plays.length === 0 && danger === 0 && best.card.cost <= 1 && state.round < 3) break;
      plays.push({ card: best.card, lane: best.lane, why: describe(state, best.card, best.lane) });
      left -= best.card.cost;
      hand.splice(hand.indexOf(best.card), 1);
      simBoard.ai[best.lane] = best.card;
    }
    return plays;
  }

  return { planTurn: planTurn, threat: threat };
})();
