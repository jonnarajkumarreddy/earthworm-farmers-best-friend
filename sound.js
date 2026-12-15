// Every sound is synthesised with the Web Audio API.
'use strict';

const sound = (() => {
  let ac = null, out = null, noise = null, muted = true, next = 0, lastDrip = 0, water = null, rain = null, call = 2;
  const scale = [220, 247, 294, 330, 370, 440, 494, 587, 660, 740];
  function tone(f, dur, vol, type = 'sine', delay = 0, glide = 1) {
    if (!ac) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * glide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  function thud(freq, vol) {
    if (!ac) return;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
    s.connect(f).connect(g).connect(out); s.start();
  }
  return {
    start() {
      if (ac) { ac.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC(); out = ac.createGain(); out.gain.value = muted ? 0 : 0.8; out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 0.14, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    },
    toggle() { muted = !muted; if (out) out.gain.value = muted ? 0 : 0.8; return muted; },
    crunch() { thud(500 + Math.random() * 500, 0.15); },
    plug() { thud(260, 0.5); tone(140, 0.18, 0.15, 'triangle', 0, 0.7); },
    drip(k) { if (ac && ac.currentTime - lastDrip > 0.14) { lastDrip = ac.currentTime; tone(480 + k * 480, 0.14, 0.06, 'sine', 0, 1.6); } },
    eat() { tone(300, 0.12, 0.18, 'triangle', 0, 2); tone(600, 0.14, 0.1, 'triangle', 0.08, 1.3); },
    feed() { [294, 370, 440].forEach((f, i) => tone(f, 0.45, 0.12, 'triangle', i * 0.08)); },
    warn() { tone(520, 0.14, 0.14, 'square'); tone(390, 0.2, 0.14, 'square', 0.16); },
    hurt() { tone(180, 0.35, 0.2, 'sawtooth', 0, 0.45); },
    bloom(n) { scale.slice(2, 4 + n * 2).forEach((f, i) => tone(f, 0.9, 0.09, 'sine', i * 0.09)); },
    coins() { for (let i = 0; i < 7; i++) tone(1200 + (i % 3) * 260, 0.18, 0.07, 'triangle', i * 0.09); },
    // the field itself: running water, birds by day, crickets by night, rain
    ambient(dt, flow, night, raining) {
      if (!ac) return;
      if (!water) {
        const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        const loop = (type, freq, q) => {
          const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
          s.buffer = buf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
          s.connect(f).connect(g).connect(out); s.start();
          return { g, f };
        };
        water = loop('bandpass', 900, 1.2); rain = loop('highpass', 2500, 0.5);
      }
      const t = ac.currentTime;
      water.g.gain.setTargetAtTime(Math.min(0.09, flow * 0.0016), t, 0.15);
      water.f.frequency.setTargetAtTime(700 + Math.random() * 700, t, 0.08);
      rain.g.gain.setTargetAtTime(raining ? 0.07 : 0, t, 0.5);
      if ((call -= dt) > 0) return;
      if (night > 0.5) { call = 0.9; for (let i = 0; i < 3; i++) tone(4200, 0.04, 0.012, 'sine', i * 0.07); }
      else { call = 2.5 + Math.random() * 4; const f = 2200 + Math.random() * 900; tone(f, 0.12, 0.025, 'sine', 0, 1.35); tone(f * 1.2, 0.1, 0.02, 'sine', 0.16, 0.8); }
    },
    quiet() { if (water) { water.g.gain.value = 0; rain.g.gain.value = 0; } },
    tick(dt, growth) { // the music gets busier as the field grows
      if (!ac || (next -= dt) > 0) return;
      next = 1.7 - growth * 1.2;
      const n = Math.random() * (4 + growth * 6) | 0;
      tone(scale[n], 1.6, 0.04);
      if (growth > 0.4) tone(scale[(n + 2) % scale.length], 1.2, 0.025, 'triangle', next / 2);
      if (Math.random() < 0.35) tone(110, 3, 0.05);
    }
  };
})();
