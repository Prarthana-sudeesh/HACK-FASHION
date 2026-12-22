// The consultation's sound, synthesised in the browser with the Web Audio API
// (no files, no licensing): a slow felt-piano lullaby over a warm pad, plus
// soft glass chimes for button presses. One switch controls all of it.

type Listener = (on: boolean) => void;

let ctx: AudioContext | null = null;
let music: GainNode | null = null;
let effects: GainNode | null = null;
let room: ConvolverNode | null = null;
let timer: number | undefined;
let pad: OscillatorNode[] = [];
let enabled = false;
let beat = 0;
let chimeStep = 0;
const listeners = new Set<Listener>();

// Fmaj9, Dm9, Bbmaj7, C6: each bar is a pad root pair and a gentle melody pool.
const BARS = [
  { pad: [174.61, 261.63], notes: [349.23, 440.0, 523.25, 659.25, 783.99] },
  { pad: [146.83, 220.0], notes: [293.66, 349.23, 440.0, 523.25, 659.25] },
  { pad: [116.54, 174.61], notes: [233.08, 293.66, 349.23, 440.0, 587.33] },
  { pad: [130.81, 196.0], notes: [261.63, 329.63, 392.0, 440.0, 523.25] },
];
// Which note of the pool to play on each of eight beats (-1 rests).
const PHRASE = [0, 2, 3, -1, 4, 3, 1, -1];
const BEAT_MS = 1150;
const CHIMES = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0];

export const soundEnabled = (): boolean => enabled;

export function onSoundChange(fn: Listener): () => void {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

const announce = () => listeners.forEach((fn) => fn(enabled));

/** A short synthetic reverb tail, so notes bloom instead of beeping. */
function impulse(c: AudioContext): AudioBuffer {
  const length = Math.floor(c.sampleRate * 3.2);
  const buffer = c.createBuffer(2, length, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
  }
  return buffer;
}

function tone(c: AudioContext, out: AudioNode, freq: number, peak: number, attack: number, decay: number, at = c.currentTime) {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + decay + 0.05);
}

function playBeat() {
  if (!ctx || !music) return;
  const bar = BARS[Math.floor(beat / PHRASE.length) % BARS.length];
  const step = beat % PHRASE.length;
  if (step === 0) {
    pad.forEach((osc, i) => osc.frequency.setTargetAtTime(bar.pad[Math.floor(i / 2)], ctx!.currentTime, 1.2));
  }
  const n = PHRASE[step];
  if (n >= 0) {
    // Felt piano: a soft fundamental with a faint, quicker octave.
    tone(ctx, music, bar.notes[n], 0.2, 0.04, 3.4);
    tone(ctx, music, bar.notes[n] * 2, 0.025, 0.03, 1.4);
  }
  beat++;
}

export async function startSound(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (enabled) return true;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const c = (ctx = new AC());
    await c.resume();
    room = c.createConvolver();
    room.buffer = impulse(c);
    const wet = c.createGain();
    wet.gain.value = 0.55;
    const warm = c.createBiquadFilter();
    warm.type = "lowpass";
    warm.frequency.value = 2200;
    room.connect(wet).connect(warm).connect(c.destination);

    music = c.createGain();
    music.gain.setValueAtTime(0.0001, c.currentTime);
    music.gain.exponentialRampToValueAtTime(0.55, c.currentTime + 3);
    music.connect(warm);
    music.connect(room);

    effects = c.createGain();
    effects.gain.value = 0.6;
    effects.connect(c.destination);
    effects.connect(room);

    pad = BARS[0].pad.flatMap((f) =>
      [-4, 4].map((detune) => {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = "sine";
        osc.frequency.value = f;
        osc.detune.value = detune;
        gain.gain.value = 0.045;
        osc.connect(gain).connect(music!);
        osc.start();
        return osc;
      }),
    );
    beat = 0;
    enabled = true;
    playBeat();
    timer = window.setInterval(playBeat, BEAT_MS);
    document.addEventListener("visibilitychange", onVisibility);
    announce();
    return true;
  } catch {
    enabled = false;
    return false;
  }
}

function onVisibility() {
  if (!ctx) return;
  void (document.hidden ? ctx.suspend() : ctx.resume());
}

export function stopSound(): void {
  if (!ctx || !enabled) return;
  enabled = false;
  window.clearInterval(timer);
  document.removeEventListener("visibilitychange", onVisibility);
  const c = ctx;
  music?.gain.cancelScheduledValues(c.currentTime);
  music?.gain.setTargetAtTime(0.0001, c.currentTime, 0.25);
  effects?.gain.setTargetAtTime(0.0001, c.currentTime, 0.1);
  window.setTimeout(() => void c.close(), 900);
  ctx = null;
  music = effects = null;
  room = null;
  pad = [];
  announce();
}

/** A small two-note glass chime. Silent unless sound is on. */
export function chime(): void {
  if (!ctx || !effects || !enabled) return;
  const f = CHIMES[chimeStep++ % CHIMES.length];
  const t = ctx.currentTime;
  tone(ctx, effects, f, 0.11, 0.008, 1.3, t);
  tone(ctx, effects, f * 2.76, 0.018, 0.005, 0.45, t); // inharmonic partial: the "glass"
  tone(ctx, effects, f * 1.5, 0.06, 0.008, 1.1, t + 0.09);
}
