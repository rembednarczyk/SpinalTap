/** The canvas a frame is drawn on, as `captureFrame` reads it. */
export interface CapturedStage {
  readonly engine: { getRenderingCanvas(): { toDataURL(type: string): string } | null };
}

/**
 * The canvas as it is now, as a PNG data URL (the debug `capture`, the NPR snapshot): the
 * snapshot test compares these pixels instead of waiting for the browser's compositor, which
 * under SwiftShader may not settle within a test's patience. It draws nothing itself (G-031):
 * the canvas keeps its frame (`preserveDrawingBuffer`), and a frame drawn here, past the GPU
 * pacer, put a whole frame of SwiftShader work in front of the readback. Callers wait for a
 * frame drawn after their step (debug `frames()`) or for the reference still. Out of
 * `BabylonRenderer` (ADR-0031: its facade within 20 members) since ADR-0112's `setWeather`.
 */
export const captureFrame = (stage: CapturedStage): string => stage.engine.getRenderingCanvas()?.toDataURL("image/png") ?? "";
