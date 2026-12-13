import type { Message } from "../message";

/**
 * English texts of the boot (G-1277): the screen when the map's tiles did not come before the game's code loaded, so
 * the page shows them on its own, without the rest of the catalog (`boot-text.ts`).
 */
export const enBoot = {
  "boot.failed": "The city map did not load. Check your connection and try again.",
  "boot.retry": "Try again",
} as const satisfies Readonly<Record<string, Message>>;

export type BootKey = keyof typeof enBoot;
