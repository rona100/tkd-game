/** Runs game logic at a fixed rate regardless of the display's frame rate. */
export class FixedStep {
  private acc = 0;

  constructor(
    private readonly stepMs = 1000 / 60,
    private readonly maxSteps = 5,
  ) {}

  /** Adds `deltaMs` of real time and runs `step` once per whole step owed. Returns the steps run. */
  advance(deltaMs: number, step: () => void): number {
    this.acc += deltaMs;
    let n = 0;
    // Small epsilon so 2 × (1000/60) counts as two steps despite float rounding.
    while (this.acc >= this.stepMs - 1e-6 && n < this.maxSteps) {
      step();
      this.acc -= this.stepMs;
      n++;
    }
    // Too far behind (tab was hidden): drop the backlog instead of fast-forwarding.
    if (n === this.maxSteps && this.acc >= this.stepMs) this.acc = 0;
    return n;
  }
}
