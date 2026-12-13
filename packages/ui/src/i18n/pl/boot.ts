import type { BootKey } from "../en/boot";
import type { Message } from "../message";

/** Polish texts of the boot: the English keys. */
export const plBoot = {
  "boot.failed": "Nie wczytała się mapa miasta. Sprawdź połączenie i spróbuj ponownie.",
  "boot.retry": "Spróbuj ponownie",
} as const satisfies Readonly<Record<BootKey, Message>>;
