/** `EXT_disjoint_timer_query_webgl2`: the constants the timer needs; many phones do not give it. */
interface TimerExtension {
  readonly TIME_ELAPSED_EXT: number;
  readonly GPU_DISJOINT_EXT: number;
}

/** The WebGL2 calls the timer needs (a fake in tests). */
export type TimerGl = Pick<WebGL2RenderingContext, "QUERY_RESULT" | "QUERY_RESULT_AVAILABLE" | "createQuery" | "deleteQuery" | "beginQuery" | "endQuery" | "getQueryParameter" | "getParameter"> & {
  getExtension(name: string): unknown;
};

/** Queries waiting for their result at once: a card that never answers must not pile them up. */
export const MAX_QUERIES = 8;

/** The graphics card's time of each drawn frame, where the browser gives it; the times come a few frames late. */
export class GpuTimer {
  private readonly ext: TimerExtension | null;
  private readonly waiting: WebGLQuery[] = [];
  private open = false;

  constructor(
    private readonly gl: TimerGl | null,
    private readonly onTime: (ms: number) => void,
  ) {
    this.ext = (gl?.getExtension("EXT_disjoint_timer_query_webgl2") as TimerExtension | null | undefined) ?? null;
  }

  /** The browser gives the card's time at all. */
  get available(): boolean {
    return this.ext !== null;
  }

  begin(): void {
    if (!this.gl || !this.ext || this.open || this.waiting.length >= MAX_QUERIES) return;
    const query = this.gl.createQuery();
    if (!query) return;
    this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, query);
    this.waiting.push(query);
    this.open = true;
  }

  end(): void {
    if (!this.gl || !this.ext || !this.open) return;
    this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
    this.open = false;
  }

  /** Hands on the finished times. A disjoint card (its clock changed, another page took it) makes them worthless. */
  poll(): void {
    const { gl, ext } = this;
    if (!gl || !ext || this.open) return;
    const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT) === true;
    while (this.waiting.length > 0 && gl.getQueryParameter(this.waiting[0]!, gl.QUERY_RESULT_AVAILABLE) === true) {
      const query = this.waiting.shift()!;
      if (!disjoint) this.onTime((gl.getQueryParameter(query, gl.QUERY_RESULT) as number) / 1e6);
      gl.deleteQuery(query);
    }
  }
}
