// Soothing ambient soundscape generated in the browser with the Web Audio API.
// No audio files and no licensing. Silent until the visitor switches it on.
// A slow chord progression (Gmaj7, Em7, Cmaj7, Dsus2) drifts through a warm
// low-pass filter and a soft echo. Playing stops cleanly when switched off.

type Chord = [number, number, number, number];
const PROGRESSION: Chord[] = [
  [98.0, 123.47, 146.83, 185.0], // G2 B2 D3 F#3 (Gmaj7)
  [82.41, 98.0, 123.47, 146.83], // E2 G2 B2 D3 (Em7)
  [130.81, 164.81, 196.0, 246.94], // C3 E3 G3 B3 (Cmaj7)
  [73.42, 110.0, 146.83, 164.81], // D2 A2 D3 E3 (Dsus2)
];
const STEP_SECONDS = 9;
const LEVEL = 0.075;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let oscillators: OscillatorNode[] = [];
let extra: AudioNode[] = [];
let timer: number | undefined;

export function ambientPlaying(): boolean {
  return Boolean(master && ctx && ctx.state === "running");
}

export async function startAmbient(): Promise<void> {
  if (typeof window === "undefined" || ambientPlaying()) return;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  ctx = ctx ?? new AC();
  await ctx.resume();
  const c = ctx;
  const now = c.currentTime;

  master = c.createGain();
  master.gain.setValueAtTime(0, now);
  master.gain.linearRampToValueAtTime(LEVEL, now + 6); // a long, gentle fade-in

  // Warm, muffled tone: low-pass with a slow sweep.
  const filter = c.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 700;
  filter.Q.value = 0.4;
  const sweep = c.createOscillator();
  const sweepGain = c.createGain();
  sweep.frequency.value = 0.03;
  sweepGain.gain.value = 180;
  sweep.connect(sweepGain).connect(filter.frequency);
  sweep.start();

  // Soft echo for air and space.
  const delay = c.createDelay(1.5);
  delay.delayTime.value = 0.46;
  const feedback = c.createGain();
  feedback.gain.value = 0.32;
  const wet = c.createGain();
  wet.gain.value = 0.28;
  filter.connect(master);
  filter.connect(delay);
  delay.connect(feedback).connect(delay);
  delay.connect(wet).connect(master);
  master.connect(c.destination);

  // Four voices, each with two slightly detuned sines for a chorus shimmer.
  const start = PROGRESSION[0];
  oscillators = start.flatMap((f) =>
    [-5, 5].map((detune) => {
      const osc = c.createOscillator();
      osc.type = "sine";
      osc.frequency.value = f;
      osc.detune.value = detune;
      const g = c.createGain();
      g.gain.value = 0.22;
      osc.connect(g).connect(filter);
      osc.start();
      return osc;
    }),
  );
  extra = [sweep, sweepGain, filter, delay, feedback, wet];

  // Move the chord every few seconds, gliding rather than jumping.
  let step = 0;
  timer = window.setInterval(() => {
    if (!ctx) return;
    step = (step + 1) % PROGRESSION.length;
    const chord = PROGRESSION[step];
    const t = ctx.currentTime;
    oscillators.forEach((osc, i) => {
      osc.frequency.cancelScheduledValues(t);
      osc.frequency.setValueAtTime(osc.frequency.value, t);
      osc.frequency.exponentialRampToValueAtTime(chord[Math.floor(i / 2)], t + 3.5);
    });
  }, STEP_SECONDS * 1000);
}

export function stopAmbient(): void {
  if (!ctx || !master) return;
  const c = ctx;
  const m = master;
  m.gain.cancelScheduledValues(c.currentTime);
  m.gain.setValueAtTime(m.gain.value, c.currentTime);
  m.gain.linearRampToValueAtTime(0, c.currentTime + 1.6);
  if (timer !== undefined) window.clearInterval(timer);
  timer = undefined;
  const toStop = oscillators;
  const toDisconnect = extra;
  window.setTimeout(() => {
    toStop.forEach((o) => {
      try {
        o.stop();
      } catch {
        /* already stopped */
      }
      o.disconnect();
    });
    toDisconnect.forEach((n) => n.disconnect());
    m.disconnect();
  }, 1800);
  oscillators = [];
  extra = [];
  master = null;
}
