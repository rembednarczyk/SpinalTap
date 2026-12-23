/**
 * Times of the frames of the last `span` ms, the whole frame's or a part's: the mean, the median, the 95th percentile and
 * the longest (the crowd trial's panel, T0).
 */
export class FrameTimes {
  private readonly frames: { readonly at: number; readonly ms: number }[] = [];
  private last: number | null = null;
  /** The longest frame since the start or `reset`, outside the window too: a rare hitch must stay on the panel. */
  longest = 0;

  constructor(private readonly span = 30_000) {}

  /** A frame was drawn at `now` (ms). The first one has no time yet. */
  drawn(now: number): void {
    if (this.last !== null) this.add(now, now - this.last);
    this.last = now;
  }

  /** The frame at `now` took `ms`. */
  add(now: number, ms: number): void {
    this.frames.push({ at: now, ms });
    this.longest = Math.max(this.longest, ms);
    while (this.frames.length > 0 && (this.frames[0] as { at: number }).at < now - this.span) this.frames.shift();
  }

  reset(): void {
    this.frames.length = 0;
    this.last = null;
    this.longest = 0;
  }

  get count(): number {
    return this.frames.length;
  }

  /** The mean of the window, 0 with no frames: it moves where the screen's rate holds the median at 16.7 or 33.3 ms. */
  get mean(): number {
    return this.count === 0 ? 0 : this.frames.reduce((sum, f) => sum + f.ms, 0) / this.count;
  }

  /** The time `share` of the frames in the window stay within (nearest rank), 0 with no frames. */
  percentile(share: number): number {
    const ms = this.frames.map((f) => f.ms).sort((a, b) => a - b);
    return ms[Math.min(ms.length - 1, Math.max(0, Math.ceil(share * ms.length) - 1))] ?? 0;
  }
}
