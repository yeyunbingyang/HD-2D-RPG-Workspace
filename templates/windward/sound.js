// A small acoustic score. All sound sources are generated on the first gesture.
let ctx, level, strings, reflections, enabled = false;
let phraseTimer, pauseTimer, bellTimer, phrase = 0, step = 0;
const pitches = [130.81, 146.83, 174.61, 196, 220, 261.63, 293.66, 349.23, 392, 440];
// String, time until next note, and right-hand accent. Let the water fill the rests.
const phrases = [
  [[1,1.42,.84],[4,.64,.55],[5,.55,.57],[6,2.03,.88],[4,1.36,.52],[3,4.7,.72]],
  [[0,.82,.6],[3,1.37,.69],[4,.46,.56],[5,1.56,.78],[3,.92,.52],[1,5.4,.74]],
  [[4,1.05,.72],[6,1.11,.57],[8,.45,.5],[7,.86,.5],[6,2.14,.82],[4,3.8,.52]],
  [[3,.78,.63],[5,1.48,.62],[4,.45,.55],[3,1.33,.72],[2,1.42,.44],[1,6.1,.75]]
];

function stream() {
  // Different loop lengths keep the two banks from falling into a shared rhythm.
  for (const side of [-1, 1]) {
    const rate = 24000, length = (11 + side * 2) * rate;
    const buffer = ctx.createBuffer(1, length, rate);
    const data = buffer.getChannelData(0);
    let high = 0, low = 0, band = 0;
    for (let i = 0; i < length; i++) {
      const white = 2 * Math.random() - 1;
      high += .29 * (white - high);
      low += .048 * (white - low);
      band += .31 * (high - low - band);
      data[i] = .042 * band;
    }
    // Small overlapping bubbles rise in pitch as they fade into the current.
    for (let j = 0; j < length / 98; j++) {
      const start = Math.floor(Math.random() * (length - 1400));
      let angle = 0, hz = 310 + 1800 * Math.random() ** 2;
      let a = .001 + .007 * Math.random() ** 3;
      for (let k = 0; k < 1400; k++) {
        angle += hz * 2 * Math.PI / rate;
        data[start + k] += a * Math.min(k / 64, 1) * Math.sin(angle);
        hz *= 1.00017;
        a *= .995;
      }
    }
    for (let i = 0; i < length; i++) {
      data[i] *= Math.min(1, i / 5400, (length - i - 1) / 5400)
        * (.94 + .12 * Math.sin(i * Math.PI * 6 / length));
    }
    const source = ctx.createBufferSource(), pan = ctx.createStereoPanner();
    source.buffer = buffer;
    source.loop = true;
    pan.pan.value = side * .68;
    source.connect(pan).connect(level);
    source.start();
  }
}

function setup() {
  ctx = new AudioContext();
  level = ctx.createGain();
  level.gain.value = 0;
  level.connect(ctx.destination);
  strings = ctx.createStereoPanner();
  strings.pan.value = -.1;
  strings.connect(level);
  // A single shared pair of distant, muffled reflections. No feedback loop.
  reflections = ctx.createBiquadFilter();
  reflections.frequency.value = 1720;
  reflections.Q.value = .5;
  strings.connect(reflections);
  for (const [time, side, amount] of [[.233,.61,.18],[.487,-.5,.09]]) {
    const delay = ctx.createDelay(), pan = ctx.createStereoPanner(), gain = ctx.createGain();
    delay.delayTime.value = time;
    pan.pan.value = side;
    gain.gain.value = amount;
    reflections.connect(delay).connect(pan).connect(gain).connect(level);
  }
  stream();
  document.addEventListener('visibilitychange', () => { if (enabled) sync(); });
}

// A pluck loses its higher partials first. The little downward pitch bend is
// greatest at the initial release, before the string settles.
function tone(f, strength, bell = false) {
  const now = ctx.currentTime + .015;
  const attack = bell ? .037 : .009;
  const partials = bell
    ? [[1,1,1.76],[2.013,.32,1.26],[3.92,.085,.86]]
    : [[1,1,4.7],[2,.51,2.47],[3.004,.29,1.58],[4.012,.12,.87],[6.025,.078,.46],[7.04,.03,.29]];
  for (const [ratio, volume, length] of partials) {
    const osc = ctx.createOscillator(), amp = ctx.createGain();
    osc.frequency.value = f * ratio;
    if (!bell) {
      osc.detune.setValueAtTime(13, now);
      osc.detune.setTargetAtTime(0, now, .052);
    }
    amp.gain.setValueAtTime(0, now);
    amp.gain.linearRampToValueAtTime(strength * volume, now + attack);
    amp.gain.exponentialRampToValueAtTime(.00001, now + length);
    amp.gain.linearRampToValueAtTime(0, now + length + .02);
    osc.connect(amp).connect(strings);
    osc.onended = () => { osc.disconnect(); amp.disconnect(); };
    osc.start(now);
    osc.stop(now + length + .03);
  }
}

function playNext() {
  if (!enabled || document.hidden) return;
  const [note, gap, accent] = phrases[phrase][step++];
  tone(pitches[note], .105 * accent);
  if (step === phrases[phrase].length) {
    phrase = (phrase + 1) % phrases.length;
    step = 0;
  }
  phraseTimer = setTimeout(playNext, gap * (945 + 115 * Math.random()));
}

async function sync() {
  clearTimeout(phraseTimer);
  clearTimeout(bellTimer);
  clearTimeout(pauseTimer);
  if (!enabled || document.hidden) {
    level.gain.setTargetAtTime(0, ctx.currentTime, .045);
    pauseTimer = setTimeout(() => {
      if (!enabled || document.hidden) ctx.suspend().catch(() => {});
    }, 420);
    return;
  }
  await ctx.resume();
  if (!enabled || document.hidden) return;
  level.gain.setTargetAtTime(1, ctx.currentTime, .12);
  clearTimeout(phraseTimer);
  phraseTimer = setTimeout(playNext, 230);
}

export async function setSound(on) {
  if (!!on === enabled) return enabled;
  try {
    if (!ctx) setup();
    enabled = !!on;
    await sync();
  } catch {
    enabled = false;
    if (ctx) ctx.close().catch(() => {});
    ctx = null;
  }
  return enabled;
}

export function chime(stage = 0) {
  if (!enabled || document.hidden) return;
  clearTimeout(bellTimer);
  const f = [261.63,293.66,349.23,392,440,523.25][stage] || 261.63;
  bellTimer = setTimeout(() => tone(f * 2, .028, true), 115);
}
