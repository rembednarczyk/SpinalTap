/** The card keeps up while a frame is done this soon after it was drawn (ms), the frames before it in the queue included. */
export const KEEPS_UP_MS = 300;
/** So many frames in a row, one or two seconds of play: a single quick frame, before the city is in it, says nothing of the next ones. */
export const KEPT_UP_FRAMES = 60;
/** The third frame is judged, and the pace with two measured, over so many drawn frames, two or three seconds. */
export const JUDGED_FRAMES = 60;
/** It stays without a question while no more of them than a fifth came from the processor to a queue still full. */
export const MOST_HELD = 12;
/** Where more did, it stays only if it makes the frame a tenth shorter than two in flight. */
export const WORTH = 0.9;
/** Half a minute: how long it rests before it is tried again, and how long a pace with two is good for. The player walks to another street. */
export const REST_FRAMES = 900;

/**
 * Whether a third frame may wait for the graphics card (ADR-0079): only on a card that keeps up, and only where it helps.
 *
 * With two in flight the page may wait for the card's word that comes late; a third fills that wait (Krakowskie: 37.5 ms with
 * two, 30.8 with three). Where the card itself is slower than the processor (the Rynek with `?look=full`: 46 ms with either)
 * it only delays the stick by a frame. With two in flight both look the same, the queue is always full; with three the first
 * has a place when the processor is ready and the second is full again. A card quicker than its word is late by three frames
 * fills the queue, too: there the frame's own length decides, against the last one measured with two.
 */
export class ThirdFrame {
  /** Finished frames in a row that were done in time. */
  private kept = 0;
  /** Frames still to be drawn with two before the third is tried again. */
  private rest = 0;
  /** The frame being prepared found the queue full. */
  private refusedOnce = false;
  /** The frames drawn from the one at `from` (ms) on, all with three allowed or all with two, and how many after it had been refused. */
  private readonly count = { third: false, from: 0, frames: 0, refused: 0 };
  /** A frame with two in flight (ms), and the frames drawn since it was measured; it is before every trial. */
  private readonly two = { ms: 0, age: Infinity };

  get allowed(): boolean {
    return this.keptUp && this.rest === 0;
  }

  /** The card keeps up, whether or not the third frame helps. */
  get keptUp(): boolean {
    return this.kept >= KEPT_UP_FRAMES && this.two.age < Infinity;
  }

  /** The card is done with a frame `ms` after its drawing. */
  finished(ms: number): void {
    if (ms <= KEEPS_UP_MS) this.kept++;
    else this.startOver();
  }

  /** The processor has a frame ready, and three are still in flight. May be told more than once a frame. */
  refused(): void {
    this.refusedOnce = true;
  }

  /** A frame is drawn at `now` (ms), with `third` telling how many might be in flight. */
  drawn(now: number, third: boolean): void {
    const { count, two } = this;
    if (count.frames === 0 || count.third !== third) Object.assign(count, { third, from: now, frames: 1, refused: 0 });
    else {
      count.frames++;
      if (this.refusedOnce) count.refused++;
    }
    this.refusedOnce = false;
    two.age++;
    this.rest = Math.max(0, this.rest - 1);
    if (count.frames < JUDGED_FRAMES) return;
    const ms = (now - count.from) / (count.frames - 1);
    if (!third) Object.assign(two, { ms, age: 0 });
    else if (count.refused > MOST_HELD) this.judge(ms);
    Object.assign(count, { from: now, frames: 1, refused: 0 });
  }

  /** The third frame, `ms` long, mostly found the queue full. */
  private judge(ms: number): void {
    if (this.two.age > REST_FRAMES) this.startOver();
    else if (ms > this.two.ms * WORTH) this.rest = REST_FRAMES;
  }

  /** Two in flight, their pace measured, until the card has kept up again. */
  private startOver(): void {
    this.kept = 0;
    this.count.frames = 0;
    this.two.age = Infinity;
  }

  /** The context was lost or restored: nothing measured before holds. */
  reset(): void {
    this.startOver();
    this.rest = 0;
  }
}
