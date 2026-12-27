/** What the page asked of the graphics card since the last `take`: the work that makes a frame long (G-2042). */
export interface GlWork {
  readonly programs: number;
  /** Names of the first few programs, as Babylon writes them into their source. */
  readonly names: readonly string[];
  readonly buffers: number;
  readonly bufferBytes: number;
  readonly textures: number;
}

/** The WebGL calls watched (a fake in tests). */
export type WatchedGl = Pick<WebGL2RenderingContext, "shaderSource" | "linkProgram" | "createBuffer" | "createTexture" | "bufferData">;

/** Names of new programs kept for a frame: the panel has a line for them. */
export const NAMES_KEPT = 3;

const NAME = /#define SHADER_NAME fragment:(\S+)/;

/** Counts new programs, buffers and textures by standing in front of the context's own calls; a developer's (`?koszt=`). */
export class GlWatch {
  private programs = 0;
  private names: string[] = [];
  private buffers = 0;
  private bufferBytes = 0;
  private textures = 0;

  constructor(gl: WatchedGl) {
    const before = <K extends keyof WatchedGl>(call: K, see: (args: readonly unknown[]) => void) => {
      const own = gl[call] as (...args: unknown[]) => unknown;
      (gl as unknown as Record<K, (...args: unknown[]) => unknown>)[call] = (...args) => {
        see(args);
        return own.apply(gl, args);
      };
    };
    before("shaderSource", ([, source]) => {
      const name = NAME.exec(String(source))?.[1];
      if (name && this.names.length < NAMES_KEPT && !this.names.includes(name)) this.names.push(name);
    });
    before("linkProgram", () => void this.programs++);
    before("createBuffer", () => void this.buffers++);
    before("createTexture", () => void this.textures++);
    before("bufferData", ([, data]) => void (this.bufferBytes += typeof data === "number" ? data : ((data as ArrayBufferView | null)?.byteLength ?? 0)));
  }

  /** The work since the last call, counted from zero again. */
  take(): GlWork {
    const { programs, names, buffers, bufferBytes, textures } = this;
    this.programs = this.buffers = this.bufferBytes = this.textures = 0;
    this.names = [];
    return { programs, names, buffers, bufferBytes, textures };
  }
}
