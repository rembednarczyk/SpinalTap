import { vi } from "vitest";

/**
 * A browser window of a given size with a WebGL 2 canvas that draws nothing but writes down what it is asked, so that the
 * real `Stage` and Babylon's real `Engine` run in Node: what size the canvas gets, how many passes a frame has, where the
 * last one draws, and what is left after a lost context (ADR-0046: no browser for a question of sizes).
 */
export interface FakePage {
  readonly canvas: HTMLCanvasElement;
  /** The calls of the GL since the last `calls.length = 0`, by name and arguments. */
  readonly calls: { readonly name: string; readonly args: readonly unknown[] }[];
  /** The window takes a new size, or a new pixel ratio (a turned phone, a dragged border, a zoomed page). */
  size(width: number, height: number, ratio?: number): void;
  /** The browser takes the context away and gives it back. */
  loseContext(): Promise<void>;
}

const LIMITS: Readonly<Record<string, unknown>> = { VERSION: "WebGL 2.0", RENDERER: "fake", VENDOR: "fake", MAX_SAMPLES: 4 };
/** What a GL answers that Babylon would stop at otherwise. */
const ANSWERS: Readonly<Record<string, unknown>> = { isContextLost: false, getError: 0, getShaderParameter: true, getProgramParameter: true, getShaderInfoLog: "", getProgramInfoLog: "", getExtension: null, getUniformBlockIndex: 0, getAttribLocation: 0, clientWaitSync: 0 };

const fakeGl = (canvas: { width: number; height: number }, calls: { name: string; args: readonly unknown[] }[]): object => {
  /** Every constant is a number of its own, kept by its name. */
  const names: string[] = [];
  const constant = (name: string): number => {
    if (!names.includes(name)) names.push(name);
    return names.indexOf(name) + 1;
  };
  const answer = (name: string, args: readonly unknown[]): unknown => {
    if (name === "getParameter") return LIMITS[names[(args[0] as number) - 1] ?? ""] ?? 4096;
    if (name === "checkFramebufferStatus") return constant("FRAMEBUFFER_COMPLETE");
    if (name === "getContextAttributes") return { stencil: true };
    if (name === "getShaderPrecisionFormat") return { precision: 23 };
    if (name in ANSWERS) return ANSWERS[name];
    return name === "getUniformLocation" ? { uniform: args[1] } : {};
  };
  return new Proxy({}, {
    get: (own: Record<string, unknown>, key) => {
      const name = String(key);
      if (name === "drawingBufferWidth") return canvas.width;
      if (name === "drawingBufferHeight") return canvas.height;
      if (name in own) return own[name];
      if (/^[A-Z][A-Z0-9_]*$/.test(name)) return constant(name);
      return (...args: unknown[]) => (calls.push({ name, args }), answer(name, args));
    },
    has: () => true,
  });
};

/** Put `vi.unstubAllGlobals()` after each test. */
export const fakePage = (width: number, height: number, ratio = 1): FakePage => {
  const calls: { name: string; args: readonly unknown[] }[] = [];
  const heard = new Map<string, ((e: unknown) => void)[]>();
  const listen = (name: string, f: (e: unknown) => void): void => void heard.set(name, [...(heard.get(name) ?? []), f]);
  const tell = (name: string): void => (heard.get(name) ?? []).forEach((f) => f({ preventDefault: () => {} }));
  const element = { addEventListener: listen, removeEventListener: () => {}, style: {}, setAttribute: () => {} };
  const canvas = { ...element, width: 300, height: 150, clientWidth: width, clientHeight: height, getBoundingClientRect: () => ({ left: 0, top: 0, width: canvas.clientWidth, height: canvas.clientHeight }), getContext: (): object => gl };
  const gl = fakeGl(canvas, calls);
  const page = { innerWidth: width, innerHeight: height, devicePixelRatio: ratio, addEventListener: listen, removeEventListener: () => {}, setTimeout, clearTimeout, requestAnimationFrame: () => 0, cancelAnimationFrame: () => {} };
  vi.stubGlobal("window", page);
  vi.stubGlobal("WebGL2RenderingContext", class {});
  vi.stubGlobal("document", { ...element, createElement: () => ({ ...element, getContext: () => null }), body: { appendChild: () => {} } });
  return {
    canvas: canvas as unknown as HTMLCanvasElement,
    calls,
    size(w, h, r = page.devicePixelRatio) {
      Object.assign(canvas, { clientWidth: w, clientHeight: h });
      Object.assign(page, { innerWidth: w, innerHeight: h, devicePixelRatio: r });
      tell("resize");
    },
    async loseContext() {
      tell("webglcontextlost");
      tell("webglcontextrestored");
      await new Promise((done) => setTimeout(done, 20));
    },
  };
};
