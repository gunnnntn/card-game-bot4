'use strict';
/* Ember Ledger — procedural WebAudio sfx, floating damage numbers,
   screen shake and the winning ember-confetti. No audio files, no network. */
window.EL = window.EL || {};

EL.fx = (function () {
  let ctx = null;
  let muted = false;

  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ac = audio();
    if (!ac) return;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    amp.gain.setValueAtTime(gain || 0.12, ac.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  function noiseBurst(dur, gain) {
    if (muted) return;
    const ac = audio();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const amp = ac.createGain();
    amp.gain.value = gain || 0.15;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    src.connect(filter).connect(amp).connect(ac.destination);
    src.start();
  }

  const sfx = {
    click: function () { tone(660, 0.07, 'triangle', 0.08); },
    pick: function () { tone(520, 0.09, 'triangle', 0.09, 780); },
    play: function () { noiseBurst(0.12, 0.10); tone(330, 0.14, 'triangle', 0.10, 495); },
    hit: function () { noiseBurst(0.18, 0.20); tone(140, 0.20, 'sawtooth', 0.10, 70); },
    block: function () { tone(880, 0.16, 'square', 0.05, 660); },
    heal: function () { tone(523, 0.22, 'sine', 0.09, 784); },
    banish: function () { tone(990, 0.35, 'sine', 0.10, 180); },
    hurt: function () { tone(196, 0.30, 'sawtooth', 0.12, 98); noiseBurst(0.22, 0.14); },
    win: function () {
      [523, 659, 784, 1047].forEach(function (f, i) {
        setTimeout(function () { tone(f, 0.4, 'triangle', 0.12); }, i * 140);
      });
    },
    lose: function () {
      [392, 330, 262, 196].forEach(function (f, i) {
        setTimeout(function () { tone(f, 0.45, 'triangle', 0.11); }, i * 170);
      });
    }
  };

  /* A damage/heal number that floats up from an element and fades. */
  function floater(anchorEl, text, cls) {
    if (!anchorEl) return;
    const host = document.getElementById('fx');
    const r = anchorEl.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'floater ' + (cls || '');
    el.textContent = text;
    el.style.left = (r.left + r.width / 2) + 'px';
    el.style.top = (r.top + r.height / 3) + 'px';
    host.appendChild(el);
    setTimeout(function () { el.remove(); }, 1150);
  }

  function shake() {
    const app = document.getElementById('app');
    app.classList.remove('shake');
    void app.offsetWidth;
    app.classList.add('shake');
  }

  /* Ember confetti: little glowing squares raining over the win screen. */
  function confetti(host, count) {
    const colors = ['#ff7a1a', '#ffc21a', '#1e9be0', '#35b558', '#9b4dff', '#fff3d6'];
    for (let i = 0; i < (count || 90); i++) {
      const bit = document.createElement('div');
      bit.className = 'confettiBit';
      bit.style.left = (Math.random() * 100) + '%';
      bit.style.background = colors[i % colors.length];
      bit.style.animationDelay = (Math.random() * 0.9) + 's';
      bit.style.animationDuration = (2.2 + Math.random() * 1.8) + 's';
      bit.style.transform = 'rotate(' + Math.floor(Math.random() * 360) + 'deg)';
      if (i % 3 === 0) { bit.style.borderRadius = '50%'; bit.style.height = '11px'; }
      if (i % 5 === 0) { bit.style.width = '7px'; bit.style.height = '19px'; }
      host.appendChild(bit);
    }
  }

  return {
    sfx: sfx,
    floater: floater,
    shake: shake,
    confetti: confetti,
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; }
  };
})();
