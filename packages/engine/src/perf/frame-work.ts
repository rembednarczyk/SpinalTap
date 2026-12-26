/** The scene's drawing calls: the shadow maps, the geometry buffer, the full-screen passes with the glow, and the picture with all else. */
export const DRAW_PARTS = ["shadow", "buffer", "image", "effects"] as const;
/** The page's work besides the steps and the drawing: the figures' poses, their hair and cloth, the city's movers, the tiles' stream, the HUD, asking the card whether it is done, and all else. */
export const REST_PARTS = ["poses", "springs", "drones", "cars", "tiles", "hud", "ask", "other"] as const;
export type WorkPart = "step" | (typeof DRAW_PARTS)[number] | (typeof REST_PARTS)[number];
/** The processor's time by part (ms); together all of it. */
export type FrameWork = Readonly<Record<WorkPart, number>>;

const none = (): Record<WorkPart, number> => ({ step: 0, shadow: 0, buffer: 0, image: 0, effects: 0, poses: 0, springs: 0, drones: 0, cars: 0, tiles: 0, hud: 0, ask: 0, other: 0 });

/** The parts' times together (ms). */
export const workOf = (work: FrameWork, parts: readonly WorkPart[]): number => parts.reduce((sum, part) => sum + work[part], 0);

/**
 * Splits a turn of the page into the parts that ran in it: every moment belongs to exactly one, the innermost, so they always
 * add up to the whole. A step of the simulation is one part, whatever runs in it.
 */
export class WorkSplit {
  private readonly open: WorkPart[] = [];
  private from = 0;
  private work = none();

  constructor(private readonly clock: () => number) {}

  /** A turn begins. One that broke off half way leaves nothing open. */
  begin(): void {
    this.open.splice(0, Infinity, "other");
    this.from = this.clock();
  }

  /** From now on `part`, until its `leave`; no part's outside a turn. */
  enter(part: WorkPart): void {
    const now = this.open.at(-1);
    if (now === undefined) return;
    this.count();
    this.open.push(now === "step" ? now : part);
  }

  leave(): void {
    if (this.open.length === 0) return;
    this.count();
    this.open.pop();
  }

  /** The turn is over. */
  end(): void {
    this.count();
    this.open.length = 0;
  }

  /** The time so far of the turns since the last `take`. */
  get total(): number {
    return Object.values(this.work).reduce((a, b) => a + b, 0);
  }

  take(): FrameWork {
    const { work } = this;
    this.work = none();
    return work;
  }

  /** Counts every call of `owner[name]` (a method or a getter) as the part `partOf` its object, null as no part of its own; `seen` gets what a counted one gave. */
  watch<T extends object>(owner: T, name: keyof T & string, partOf: (self: T) => WorkPart | null, seen: (result: unknown) => void = () => {}): void {
    const own = descriptorOf(owner, name);
    const timed = (self: T, run: () => unknown): unknown => {
      const part = partOf(self);
      if (part === null) return run();
      this.enter(part);
      try {
        const result = run();
        seen(result);
        return result;
      } finally {
        this.leave();
      }
    };
    const { get, value } = own;
    const call = value as (...args: unknown[]) => unknown;
    Object.defineProperty(
      owner,
      name,
      get
        ? { configurable: true, get(this: T) { return timed(this, () => get.call(this)); } }
        : { configurable: true, writable: true, value(this: T, ...args: unknown[]) { return timed(this, () => call.apply(this, args)); } },
    );
  }

  private count(): void {
    const part = this.open.at(-1);
    const now = this.clock();
    if (part) this.work[part] += now - this.from;
    this.from = now;
  }
}

/** Where `name` is defined: on the object itself or on its class. */
const descriptorOf = (owner: object, name: string): PropertyDescriptor => {
  for (let at: object | null = owner; at; at = Object.getPrototypeOf(at) as object | null) {
    const own = Object.getOwnPropertyDescriptor(at, name);
    if (own) return own;
  }
  throw new Error(`nothing to count: ${name}`);
};
