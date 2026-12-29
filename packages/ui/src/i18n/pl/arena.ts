import type { ArenaKey } from "../en/arena";
import type { Message } from "../message";

/** Polish texts of the arena's panel: the English keys. */
export const plArena = {
  "arena.situation": "Sytuacja",
  "arena.stop": "Zatrzymanie",
  "arena.chod": "Chód i bieg",
  "arena.cios": "Walka na pięści",
  "arena.powalony": "Powalony",
  "arena.oslona": "Osłona",
  "arena.oslona-ranny": "Osłona, ranny",
  "arena.auto": "Auto",
  "arena.hour": "Godzina",
  "arena.tempo": "Tempo",
  "arena.play": "Start",
  "arena.pause": "Pauza",
  "arena.step": "Klatka",
  "arena.again": "Od nowa",
  "arena.bok": "Z boku",
  "arena.przod": "Z przodu",
  "arena.loading": "Wczytuję…",
} as const satisfies Readonly<Record<ArenaKey, Message>>;
