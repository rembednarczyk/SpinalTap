/**
 * Time a frame gives a part's streaming work (ms), past the part it is in: a block of street
 * furniture of some hundred thousand vertices, or the cells of a district that came into the
 * rings, are built over frames, not in one that stalls (some hundred ms on a phone).
 */
const SLICE_MS = 8;
/**
 * A slow frame gives this share of its own length, up to `SLICE_MAX_MS`: time slicing with a budget
 * in proportion to the frame (as engines amortise streaming by a fraction of the frame time). Under
 * a software renderer a frame takes a second and more, and 8 ms of it baked W-3's blocks over some
 * hundred frames: its perf scenes waited on them past their limit (backlog, CI times). At 60 or 30
 * frames a second the share is under `SLICE_MS` and nothing changes.
 */
const SLICE_SHARE = 0.1;
const SLICE_MAX_MS = 200;

/**
 * The streaming work's slice of a frame `frameMs` long (Nystrom, "Game Programming Patterns",
 * Update Method: work spread over frames). Each part takes its own; the work starts at least one
 * piece a frame, so a slow one still gets on.
 */
export const frameSlice = (frameMs: number): number => Math.min(SLICE_MAX_MS, Math.max(SLICE_MS, SLICE_SHARE * frameMs));

/**
 * How the detail round the camera is built: "whole" all that is due in one frame (a game stepped by hand); "play" a slice
 * of the frame; "start" behind the loading screen, where nothing is drawn; "hold" there too, before the props files it is
 * baked with have come: what is baked without them is thrown away as they do (`StreetProps.setProps`), so nothing starts
 * till then (G-2132).
 */
export type DetailPace = "whole" | "play" | "start" | "hold";

/**
 * A frame's time for the detail the loading screen waits for (ms): most of the frame, as it draws nothing. `SLICE_MS` of a
 * 16 ms frame left the main thread idle for the other half. Short enough for the bar and for the files coming in between.
 */
const START_SLICE_MS = 100;

/** The slice of a frame `frameMs` long for baking detail, `needed` by the first picture of the game or ahead of the camera; 0: none. */
export const bakeSlice = (pace: DetailPace, needed: boolean, frameMs: number): number =>
  pace === "whole" ? Infinity : pace === "hold" ? 0 : pace === "start" && needed ? Math.max(START_SLICE_MS, frameSlice(frameMs)) : frameSlice(frameMs);
