import type { Message } from "../message";

/** English texts of the arena's panel (ADR-0144), a page apart from the game: they are not in its catalog (`arena-text.ts`). */
export const enArena = {
  "arena.situation": "Situation",
  "arena.stop": "Stopping",
  "arena.chod": "Gaits",
  "arena.cios": "Fist fight",
  "arena.powalony": "Knocked down",
  "arena.oslona": "Cover",
  "arena.oslona-ranny": "Cover, wounded",
  "arena.auto": "Car",
  "arena.hour": "Hour",
  "arena.tempo": "Speed",
  "arena.play": "Play",
  "arena.pause": "Pause",
  "arena.step": "Frame",
  "arena.again": "Restart",
  "arena.bok": "Side view",
  "arena.przod": "Front view",
  "arena.loading": "Loading…",
} as const satisfies Readonly<Record<string, Message>>;

export type ArenaKey = keyof typeof enArena;
