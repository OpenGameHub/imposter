// Short sounds made with Web Audio. Every card makes the same sound, so nobody can hear a secret.
(function (root) {
  'use strict';
  let ctx = null;
  let on = true;

  function note(from, to, length, delay = 0, type = 'triangle', volume = 0.12) {
    if (!on) return;
    try {
      ctx = ctx || new (root.AudioContext || root.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t);
      osc.frequency.exponentialRampToValueAtTime(to, t + length);
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + length);
    } catch { /* no audio device: play silently */ }
  }

  root.ImposterAudio = {
    set(value) { on = value; },
    pop: () => note(380, 640, 0.09),
    flip: () => note(180, 520, 0.16, 0, 'sine', 0.16),
    unflip: () => note(420, 170, 0.12, 0, 'sine', 0.1),
    tick: () => note(900, 700, 0.04, 0, 'square', 0.04),
    drum: () => { for (let i = 0; i < 12; i++) note(95, 60, 0.07, i * 0.075, 'triangle', 0.08 + i * 0.012); },
    groupWins: () => [523, 659, 784, 1047].forEach((f, i) => note(f, f, 0.28, i * 0.11)),
    imposterWins: () => [330, 311, 294, 196].forEach((f, i) => note(f, f * 0.97, 0.32, i * 0.16, 'sawtooth', 0.07)),
  };
})(window);
