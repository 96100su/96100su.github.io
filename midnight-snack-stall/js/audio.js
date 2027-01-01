// 소리: 모두 코드로 만들어요 (파일 없음). All sounds are synthesized.
(function () {
  const A = { ctx: null, master: null, muted: false, _amb: null, _paused: false };
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16]; // 5음계 (pentatonic)

  A.unlock = function () {
    try {
      if (!A.ctx) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return;
        A.ctx = new C();
        A.master = A.ctx.createGain();
        A.master.gain.value = A.muted ? 0 : 0.55;
        A.master.connect(A.ctx.destination);
        A._noise = makeNoise(A.ctx);
        startAmbience();
      }
      if (A.ctx.state === 'suspended') A.ctx.resume();
    } catch (e) {}
  };

  function makeNoise(ctx) {
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.5 + last * 3; }
    return buf;
  }

  A.setMuted = function (m) {
    A.muted = m;
    if (A.master) A.master.gain.setTargetAtTime(m || A._paused ? 0 : 0.55, A.ctx.currentTime, 0.05);
  };
  A.pause = function (p) { A._paused = p; A.setMuted(A.muted); };

  function env(g, t, a, peak, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }
  function tone(freq, type, peak, dec, when, bend) {
    if (!A.ctx) return;
    const t = A.ctx.currentTime + (when || 0);
    const o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (bend) o.frequency.exponentialRampToValueAtTime(freq * bend, t + dec);
    env(g, t, 0.005, peak, dec);
    o.connect(g); g.connect(A.master); o.start(t); o.stop(t + dec + 0.05);
  }
  function noise(dur, fType, freq, peak, when) {
    if (!A.ctx) return;
    const t = A.ctx.currentTime + (when || 0);
    const s = A.ctx.createBufferSource(); s.buffer = A._noise;
    const f = A.ctx.createBiquadFilter(); f.type = fType; f.frequency.value = freq; f.Q.value = 0.8;
    const g = A.ctx.createGain(); env(g, t, 0.02, peak, dur);
    s.connect(f); f.connect(g); g.connect(A.master);
    s.start(t, Math.random()); s.stop(t + dur + 0.1);
  }

  A.sizzle = () => { noise(0.5, 'highpass', 3500, 0.16); noise(0.35, 'bandpass', 6000, 0.08, 0.15); };
  A.ding = () => { tone(1320, 'sine', 0.18, 0.25); tone(1760, 'sine', 0.12, 0.35, 0.06); };
  A.coin = () => { tone(1568, 'square', 0.05, 0.08); tone(2093, 'square', 0.05, 0.18, 0.07); };
  A.serve = () => { tone(660, 'triangle', 0.18, 0.12, 0, 1.5); };
  A.happy = () => { tone(784, 'triangle', 0.14, 0.12); tone(988, 'triangle', 0.14, 0.12, 0.08); tone(1175, 'triangle', 0.14, 0.2, 0.16); };
  A.angry = () => { tone(220, 'sawtooth', 0.07, 0.3, 0, 0.7); };
  A.buy = () => { tone(523, 'triangle', 0.16, 0.1); tone(659, 'triangle', 0.16, 0.1, 0.07); tone(784, 'triangle', 0.16, 0.1, 0.14); tone(1047, 'triangle', 0.16, 0.3, 0.21); };
  A.nope = () => { tone(180, 'square', 0.05, 0.12); };
  A.warn = () => { tone(880, 'square', 0.07, 0.08); tone(880, 'square', 0.07, 0.08, 0.14); }; // 지금 집어요!
  A.pour = () => { noise(0.18, 'bandpass', 1800, 0.05); tone(700, 'sine', 0.05, 0.1, 0, 1.6); }; // 식혜 따르는 소리
  A.tap = () => { tone(1250, 'triangle', 0.14, 0.06, 0, 0.55); tone(620, 'sine', 0.08, 0.05); }; // 톡 하고 짧게
  A.flip = () => { noise(0.12, 'bandpass', 1800, 0.12); tone(500, 'sine', 0.06, 0.08, 0, 1.6); };
  A.bell = () => { tone(1047, 'sine', 0.15, 1.2); tone(1568, 'sine', 0.06, 1.0, 0.01); };

  // 야시장 소음 + 잔잔한 국악풍 뜯는 소리
  function startAmbience() {
    const ctx = A.ctx;
    const s = ctx.createBufferSource(); s.buffer = A._noise; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
    const g = ctx.createGain(); g.gain.value = 0.05;
    s.connect(f); f.connect(g); g.connect(A.master); s.start();
    let step = 0;
    const base = 196; // G3
    const phrase = [0, 2, 4, 2, 5, 4, 2, 0, 3, 4, 2, 1, 0, -1, 0, -1];
    A._amb = setInterval(() => {
      if (!A.ctx || A.muted || A._paused) return;
      const p = phrase[step % phrase.length]; step++;
      if (p < 0 || Math.random() < 0.15) return;
      const f1 = base * Math.pow(2, SCALE[p] / 12);
      pluck(f1, 0.06);
      if (step % 4 === 1) pluck(f1 / 2, 0.04);
    }, 700);
  }
  function pluck(freq, peak) {
    const t = A.ctx.currentTime;
    const o = A.ctx.createOscillator(), g = A.ctx.createGain(), fl = A.ctx.createBiquadFilter();
    o.type = 'triangle';
    o.frequency.setValueAtTime(freq * 1.012, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.12); // 살짝 흔드는 농현 느낌
    fl.type = 'lowpass'; fl.frequency.value = 2200;
    env(g, t, 0.004, peak, 1.4);
    o.connect(fl); fl.connect(g); g.connect(A.master); o.start(t); o.stop(t + 1.5);
  }

  window.SFX = A;
})();
