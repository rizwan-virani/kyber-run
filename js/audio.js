/* Kyber Run — synthesized sound. No audio files: every effect is generated from
 * oscillators and noise at runtime, so nothing has to be downloaded and nothing
 * is copyrighted. A low engine "hum" bed runs while you fly. */
const SFX = (() => {
  let ctx = null, master = null, hum = null, humGain = null, humFilter = null;
  let enabled = true, ready = false;

  function init() {
    if (ready) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);
      ready = true;
    } catch (e) { enabled = false; }
  }

  function resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); }

  function tone(freq, dur, type = 'sine', vol = 0.3, glideTo = null, delay = 0) {
    if (!enabled || !ready) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol = 0.3, filterFreq = 1200, type = 'bandpass') {
    if (!enabled || !ready) return;
    const n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = filterFreq; f.Q.value = 0.9;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
  }

  // bright rising chime when a kyber crystal is collected; combo raises the pitch
  function crystal(combo = 1) {
    resume();
    const base = 620 + Math.min(6, combo) * 70;
    tone(base, 0.14, 'triangle', 0.22, base * 1.5);
    tone(base * 2, 0.1, 'sine', 0.1, base * 3, 0.02);
  }
  // sparkly ascending arpeggio for the rare power cell
  function power() {
    resume();
    [520, 700, 940, 1240].forEach((f, i) => tone(f, 0.16, 'triangle', 0.2, f * 1.2, i * 0.05));
    noise(0.2, 0.08, 3000, 'highpass');
  }
  // airy whoosh when an ability fires
  function ability(color = 0.5) {
    resume();
    tone(180 + color * 180, 0.5, 'sawtooth', 0.24, 720);
    noise(0.35, 0.14, 700, 'lowpass');
  }
  // shield taking a hit and burning out
  function shield() {
    resume();
    tone(320, 0.28, 'square', 0.2, 90);
    noise(0.22, 0.16, 1600);
  }
  // the run ends — descending crunch
  function crash() {
    resume();
    tone(220, 0.6, 'sawtooth', 0.3, 40);
    noise(0.5, 0.32, 900, 'lowpass');
    tone(90, 0.7, 'sine', 0.24, 30, 0.02);
  }
  function ui() { resume(); tone(520, 0.06, 'square', 0.12); }
  function turn() { if (!enabled) return; tone(880, 0.03, 'square', 0.04); }

  // A soft low drone that runs during a live run; pitch tracks the throttle.
  function startEngine() {
    if (!enabled || !ready || hum) return;
    hum = ctx.createOscillator(); humGain = ctx.createGain();
    const sub = ctx.createOscillator();
    hum.type = 'sawtooth'; hum.frequency.value = 74;
    sub.type = 'sine'; sub.frequency.value = 42;
    humGain.gain.value = 0.05;
    humFilter = ctx.createBiquadFilter(); humFilter.type = 'lowpass'; humFilter.frequency.value = 360;
    hum.connect(humFilter); sub.connect(humFilter); humFilter.connect(humGain); humGain.connect(master);
    hum.start(); sub.start();
    hum._sub = sub;
  }
  // 0..1 throttle → nudges the drone brighter/higher as the run speeds up
  function setThrottle(v) {
    if (!hum || !ready) return;
    const f = 70 + v * 46;
    try {
      hum.frequency.setTargetAtTime(f, ctx.currentTime, 0.2);
      humFilter.frequency.setTargetAtTime(320 + v * 260, ctx.currentTime, 0.2);
    } catch (e) {}
  }
  function stopEngine() {
    if (hum) {
      try { hum.stop(); hum._sub && hum._sub.stop(); } catch (e) {}
      hum = null; humGain = null; humFilter = null;
    }
  }

  function setEnabled(v) { enabled = v; if (!v) stopEngine(); }
  function isEnabled() { return enabled; }

  return {
    init, resume, crystal, power, ability, shield, crash, ui, turn,
    startEngine, stopEngine, setThrottle, setEnabled, isEnabled,
  };
})();
