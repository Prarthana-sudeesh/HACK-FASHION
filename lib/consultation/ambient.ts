// Ambient soundscape for the consultation, generated in the browser with the
// Web Audio API: no audio files, no licensing, no dependency. Silent until the
// visitor turns it on (browsers block autoplay anyway).

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let nodes: AudioNode[] = [];

const CHORD = [196.0, 246.94, 293.66, 392.0]; // G3 B3 D4 G4: an open, airy voicing

export function ambientPlaying(): boolean {
  return Boolean(ctx && ctx.state === "running" && master);
}

export async function startAmbient(): Promise<void> {
  if (typeof window === "undefined" || ambientPlaying()) return;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  ctx = ctx ?? new AC();
  await ctx.resume();
  master = ctx.createGain();
  master.gain.setValueAtTime(0, ctx.currentTime);
  master.gain.linearRampToValueAtTime(0.09, ctx.currentTime + 3);
  master.connect(ctx.destination);

  // Slow tremolo so the pad breathes.
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.07;
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(master.gain);
  lfo.start();

  // A soft low-pass keeps it warm and muffled rather than synthetic.
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  filter.connect(master);

  const voices = CHORD.flatMap((f) =>
    [-6, 6].map((detune) => {
      const osc = ctx!.createOscillator();
      osc.type = "triangle";
      osc.frequency.value = f;
      osc.detune.value = detune;
      const g = ctx!.createGain();
      g.gain.value = 0.25;
      osc.connect(g).connect(filter);
      osc.start();
      return osc;
    }),
  );
  // A gentle sparkle: a high bell that appears every few seconds.
  const bell = window.setInterval(() => {
    if (!ctx || !master) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = [783.99, 987.77, 1174.66][Math.floor(Math.random() * 3)];
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 2.6);
    o.connect(g).connect(master!);
    o.start(t);
    o.stop(t + 2.7);
  }, 3800);

  nodes = [lfo, lfoGain, filter, ...voices];
  timer = bell;
}

let timer: number | undefined;

export function stopAmbient(): void {
  if (!ctx || !master) return;
  const m = master;
  const c = ctx;
  m.gain.cancelScheduledValues(c.currentTime);
  m.gain.linearRampToValueAtTime(0, c.currentTime + 1.2);
  window.setTimeout(() => {
    nodes.forEach((n) => {
      try {
        (n as OscillatorNode).stop?.();
      } catch {
        /* already stopped */
      }
      n.disconnect();
    });
    m.disconnect();
    nodes = [];
    master = null;
  }, 1300);
  if (timer !== undefined) window.clearInterval(timer);
  timer = undefined;
}
