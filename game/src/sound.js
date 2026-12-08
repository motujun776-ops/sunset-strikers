// Synthesised sound effects (WebAudio, no audio files): kick thump, referee
// whistle, goal cheer and a click. Created lazily on first user gesture.

export function createSound() {
  let ctx = null;
  let muted = false;
  let noiseBuf = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    } catch { ctx = null; }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = filterFreq || 1200; filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    kick() { tone(150, 0.12, 'sine', 0.5, 60); noise(0.06, 0.25, 900); },
    click() { tone(660, 0.06, 'square', 0.12); },
    whistle(blasts) {
      const n = blasts || 1;
      for (let i = 0; i < n; i += 1) {
        setTimeout(() => { tone(2350, 0.22, 'square', 0.1); tone(2480, 0.22, 'square', 0.06); }, i * 280);
      }
    },
    goal() {
      noise(1.4, 0.5, 1000);
      tone(523, 0.5, 'triangle', 0.25);
      setTimeout(() => tone(659, 0.5, 'triangle', 0.25), 120);
      setTimeout(() => tone(784, 0.7, 'triangle', 0.3), 240);
    },
  };
}
