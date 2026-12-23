// Timing for the swatch-card page turn (components/consultation/SwatchCascade).

/** Timings for one turn, in ms. Run 1 is the first turn; later turns are quicker, down to half. */
export function cascadeTiming(run: number) {
  const speed = Math.max(0.5, 0.85 - Math.max(0, run - 1) * 0.07);
  const total = Math.round(2150 * speed); // one card's flight
  // Swap the scene once the last card has landed and before the first leaves;
  // unmount once the last card is gone.
  return { speed, total, swap: Math.round(total * 0.4 + 300 * speed), end: Math.round(total + 380 * speed) };
}

