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
