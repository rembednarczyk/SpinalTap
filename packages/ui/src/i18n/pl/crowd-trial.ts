import type { CrowdTrialKey } from "../en/crowd-trial";
import type { Message } from "../message";

/** Polish texts of the crowd trial's panel: the English keys. */
export const plCrowdTrial = {
  "crowdTrial.variant": "wariant",
  "crowdTrial.image": "obraz",
  "crowdTrial.screen": "{render} (ekran {screen})",
  "crowdTrial.frame": "klatka ms",
  "crowdTrial.frameValue": "średnia {mean}, mediana {median}, p95 {p95}, max {max}, klatek {count}, najdłuższa od startu {longest}",
  "crowdTrial.cpu": "procesor tłumu ms",
  "crowdTrial.cpuValue": "średnia {mean}, mediana {median}, p95 {p95}, max {max}",
  "crowdTrial.notMeasured": "bez pomiaru",
  "crowdTrial.calls": "wywołania",
  "crowdTrial.triangles": "trójkąty",
  "crowdTrial.split": "tłum {crowd}, reszta {rest}",
  "crowdTrial.people": "osoby L0/L1/L2/L3",
  "crowdTrial.peopleValue": "{levels} z {people}",
  "crowdTrial.today": "dzisiejszy tłum",
  "crowdTrial.memory": "tłum MiB",
  "crowdTrial.memoryValue": "bufory {buffers}, tekstury {textures}",
  "crowdTrial.cast": "obsada MiB",
  "crowdTrial.castValue": "{cast} z limitu {limit}, wszystkie tekstury {all}",
  "crowdTrial.copy": "kopiuj wynik",
  "crowdTrial.copied": "skopiowano",
  "crowdTrial.selected": "zaznaczone, skopiuj ręcznie (stuknij, by wrócić do pomiaru)",
} as const satisfies Readonly<Record<CrowdTrialKey, Message>>;
