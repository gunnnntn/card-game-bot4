'use strict';
/* Ember Ledger — board rendering: fighters, lanes, hands, overlays.
   Pure view code; main.js owns the rules and calls EL.board.render(state). */
window.EL = window.EL || {};

EL.board = (function () {
  const $ = function (id) { return document.getElementById(id); };

  function suitOf(card) { return EL.SUITS[card.suit]; }

  /* One face-up card. size: 'hand' | 'lane'. opts: selected, playable, atkShown */
  function cardEl(card, size, opts) {
    opts = opts || {};
    const suit = suitOf(card);
    const el = document.createElement('div');
    el.className = 'card ' + size + ' suit-' + card.suit +
      (opts.selected ? ' selected' : '') +
      (opts.playable ? ' playable' : '') +
      (opts.dim ? ' dim' : '') +
      (card.hp < card.def ? ' wounded' : '');
    el.dataset.uid = card.uid;
    el.title = card.name + ' — cost ' + card.cost + ', ATK ' + card.atk +
      ', DEF ' + card.hp + '/' + card.def + '. ' + card.text;
    const atk = (opts.atkShown != null ? opts.atkShown : card.atk);
    el.innerHTML =
      '<div class="cardTop" style="background:' + suit.color + '">' +
        '<span class="costGem" title="Energy cost">' + card.cost + '</span>' +
        '<span class="cardName">' + card.name + '</span>' +
        '<span class="suitGlyph">' + suit.glyph + '</span>' +
      '</div>' +
      '<div class="cardArt" style="background:radial-gradient(circle at 50% 38%, ' + suit.soft + ' 0, ' + suit.color + ' 78%)">' +
        '<span class="artGlyph">' + suit.glyph + '</span>' +
        '<span class="suitName">' + suit.name.toUpperCase() + '</span>' +
        (card.shieldUp ? '<span class="shieldBadge" title="Shield up">🛡</span>' : '') +
      '</div>' +
      '<div class="cardText">' + card.text + '</div>' +
      '<div class="cardStats">' +
        '<span class="stat atk"><b>' + atk + '</b><i>ATK</i></span>' +
        '<span class="stat def"><b>' + card.hp + '</b><i>DEF</i></span>' +
      '</div>';
    return el;
  }

  function cardBackEl() {
    const el = document.createElement('div');
    el.className = 'cardBack';
    el.innerHTML = '<span>▲</span>';
    return el;
  }

  function fighterHTML(who, state) {
    const isAi = who === 'ai';
    const hp = isAi ? state.aiHp : state.meHp;
    const ember = isAi ? state.aiEmber : state.meEmber;
    const name = isAi ? 'THE AUDITOR' : 'YOU · LEDGER KEEPER';
    const face = isAi ? '☾' : '▲';
    const pct = Math.max(0, Math.min(100, hp / 30 * 100));
    return '<span class="face ' + (isAi ? 'aiFace' : 'meFace') + '">' + face + '</span>' +
      '<span class="fighterMeta"><b>' + name + '</b>' +
      '<span class="hpBar"><span class="hpFill' + (hp <= 10 ? ' low' : '') + '" style="width:' + pct + '%"></span></span></span>' +
      '<span class="hpNum">♥ ' + hp + '</span>' +
      '<span class="emberNum" title="Ember score — hero damage dealt">🔥 ' + ember + '</span>';
  }

  function render(state, ui) {
    $('aiInfo').innerHTML = fighterHTML('ai', state);
    $('meInfo').innerHTML = fighterHTML('me', state);
    $('roundBadge').textContent = 'ROUND ' + state.round;
    $('logLine').textContent = state.log;
    $('scoreBox').innerHTML =
      '<div class="scoreRow"><span>YOU</span><b>' + state.meEmber + ' 🔥</b></div>' +
      '<div class="scoreRow"><span>AUDITOR</span><b>' + state.aiEmber + ' 🔥</b></div>';

    /* Auditor hand: face-down backs, count is public information. */
    const aiHand = $('aiHand');
    aiHand.innerHTML = '';
    state.aiHand.forEach(function () { aiHand.appendChild(cardBackEl()); });
    const count = document.createElement('span');
    count.className = 'aiHandCount';
    count.textContent = state.aiHand.length + ' cards';
    aiHand.appendChild(count);

    /* Lanes */
    document.querySelectorAll('.slot').forEach(function (slot) {
      const side = slot.dataset.side;
      const lane = Number(slot.dataset.lane);
      const card = state.board[side][lane];
      slot.innerHTML = '';
      slot.classList.toggle('targetable',
        side === 'me' && !card && ui.selected != null && ui.phase === 'play');
      if (card) {
        slot.appendChild(cardEl(card, 'lane', {
          atkShown: EL.effectiveAtk(state, side, lane)
        }));
      } else {
        const ghost = document.createElement('div');
        ghost.className = 'emptySlot';
        ghost.textContent = side === 'me' ? 'play here' : 'open lane';
        slot.appendChild(ghost);
      }
    });

    /* Energy pips */
    const energy = $('energyBox');
    energy.innerHTML = '<span class="energyLabel">ENERGY</span>';
    for (let i = 0; i < state.energyMax; i++) {
      const pip = document.createElement('span');
      pip.className = 'pip' + (i < state.energy ? ' full' : '');
      energy.appendChild(pip);
    }
    const eNum = document.createElement('b');
    eNum.className = 'energyNum';
    eNum.textContent = state.energy + '/' + state.energyMax;
    energy.appendChild(eNum);

    /* Player hand */
    const hand = $('hand');
    hand.innerHTML = '';
    state.hand.forEach(function (card, i) {
      const wrap = document.createElement('div');
      wrap.className = 'handCard';
      const playable = ui.phase === 'play' && card.cost <= state.energy && state.playedThisTurn < 2;
      const el = cardEl(card, 'hand', {
        selected: ui.selected === i,
        playable: playable,
        dim: ui.phase === 'play' && !playable
      });
      el.addEventListener('click', function () { EL.game.pickCard(i); });
      wrap.appendChild(el);
      const key = document.createElement('div');
      key.className = 'keyHint';
      key.textContent = i < 5 ? String(i + 1) : '·';
      wrap.appendChild(key);
      hand.appendChild(wrap);
    });

    $('endBtn').disabled = ui.phase !== 'play';
    $('endBtn').textContent = ui.phase === 'play'
      ? 'END TURN ⏎'
      : (ui.phase === 'over' ? 'DUEL OVER' : 'AUDITOR MOVES…');
    $('handHint').textContent = ui.phase === 'play'
      ? 'Click a card, then a glowing lane — or keys 1–5, then Q / W. Played ' +
        state.playedThisTurn + '/2 this turn.'
      : 'Watch the Auditor. Its log line tells you why it played that card.';
  }

  /* ---------- overlays: title / win / loss ---------- */
  function showTitle() {
    const ov = $('overlay');
    ov.className = 'show title';
    ov.innerHTML =
      '<div class="panel">' +
        '<div class="titleSuits"><span style="color:#ff7a1a">▲</span><span style="color:#1e9be0">◆</span>' +
        '<span style="color:#35b558">♣</span><span style="color:#9b4dff">☾</span></div>' +
        '<h1>EMBER<br>LEDGER</h1>' +
        '<p class="tagline">A card duel against <b>The Auditor</b>, keeper of the burning archive.<br>' +
        'Every card you play is a line in the ledger. Make yours balance.</p>' +
        '<div class="howTo">' +
          '<div><b>1 · PLAY</b><span>Up to 2 cards a turn into the left / right lane. Energy grows each round.</span></div>' +
          '<div><b>2 · FIGHT</b><span>Cards strike the lane opposite. An empty lane means the hero takes the hit.</span></div>' +
          '<div><b>3 · OUTSMART</b><span>Pierce breaks Shield. Echo copies. Banish exiles. The Auditor explains its plays — punish them.</span></div>' +
        '</div>' +
        '<button id="playBtn">▶&nbsp; PLAY THE DUEL</button>' +
        '<p class="keysLine">Mouse, or keys <b>1–5</b> pick · <b>Q / W</b> lane · <b>Enter</b> end turn · <b>M</b> mute</p>' +
      '</div>';
    $('playBtn').addEventListener('click', function () { EL.game.startDuel(); });
  }

  function showEnd(won, state) {
    const ov = $('overlay');
    ov.className = 'show ' + (won ? 'win' : 'loss');
    ov.innerHTML =
      '<div class="panel">' +
        '<div class="endGlyph">' + (won ? '🔥' : '☾') + '</div>' +
        '<h1>' + (won ? 'LEDGER<br>BALANCED!' : 'AUDIT<br>FAILED') + '</h1>' +
        '<p class="tagline">' + (won
          ? 'The Auditor stamps your page <b>APPROVED</b> and fades into the margins.'
          : 'The Auditor closes your book. The embers keep the last word… this time.') + '</p>' +
        '<div class="finalScore">' +
          '<div><span>YOUR EMBER</span><b>' + state.meEmber + ' 🔥</b></div>' +
          '<div><span>AUDITOR EMBER</span><b>' + state.aiEmber + ' 🔥</b></div>' +
          '<div><span>ROUNDS</span><b>' + state.round + '</b></div>' +
          '<div><span>YOUR HP</span><b>♥ ' + Math.max(0, state.meHp) + '</b></div>' +
        '</div>' +
        '<button id="againBtn">↻&nbsp; DUEL AGAIN</button>' +
      '</div>';
    if (won) EL.fx.confetti(ov, 110);
    $('againBtn').addEventListener('click', function () { EL.game.startDuel(); });
  }

  function hideOverlay() {
    const ov = $('overlay');
    ov.className = '';
    ov.innerHTML = '';
  }

  return { render: render, cardEl: cardEl, showTitle: showTitle, showEnd: showEnd, hideOverlay: hideOverlay };
})();
