// audio.js — synthesised radial engine, wind, water and chimes. No audio files.
export function createAudio() {
  let ctx = null, engine = null, wind = null, muted = false;
  function ensure() {
    if (ctx || muted) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 58;
      const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
      const gain = ctx.createGain(); gain.gain.value = 0.0;
      osc.connect(filt).connect(gain).connect(ctx.destination); osc.start();
      engine = { osc, filt, gain };
      const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 700;
      const wg = ctx.createGain(); wg.gain.value = 0;
      src.connect(wf).connect(wg).connect(ctx.destination); src.start();
      wind = { filt: wf, gain: wg };
    } catch { ctx = null; }
  }
  function blip(freq, dur, type = 'sine', vol = 0.12) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  }
  return {
    start: ensure,
    toggleMute() { muted = !muted; if (engine) engine.gain.gain.value = 0; if (wind) wind.gain.gain.value = 0; return muted; },
    update(plane) {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      engine.osc.frequency.setTargetAtTime(46 + plane.throttle * 74 + plane.speed * 0.35, t, 0.08);
      engine.filt.frequency.setTargetAtTime(320 + plane.throttle * 760, t, 0.1);
      engine.gain.gain.setTargetAtTime(0.018 + plane.throttle * 0.05, t, 0.1);
      wind.filt.frequency.setTargetAtTime(420 + plane.speed * 13, t, 0.15);
      wind.gain.gain.setTargetAtTime(Math.min(0.07, plane.speed / 1400), t, 0.15);
    },
    chime() { blip(880, 0.35); setTimeout(() => blip(1318, 0.45), 110); },
    splash() { blip(190, 0.5, 'triangle', 0.16); blip(96, 0.7, 'sine', 0.14); },
    thud() { blip(64, 0.55, 'sine', 0.22); },
    warn() { blip(1180, 0.16, 'square', 0.045); },
  };
}
