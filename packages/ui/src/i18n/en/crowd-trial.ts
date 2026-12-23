import type { Message } from "../message";

/** English texts of the crowd trial's panel (T0, `?tlum=…,panel`). */
export const enCrowdTrial = {
  "crowdTrial.variant": "variant",
  "crowdTrial.image": "image",
  "crowdTrial.screen": "{render} (screen {screen})",
  "crowdTrial.frame": "frame ms",
  "crowdTrial.frameValue": "mean {mean}, median {median}, p95 {p95}, max {max}, frames {count}, longest since the start {longest}",
  "crowdTrial.cpu": "crowd CPU ms",
  "crowdTrial.cpuValue": "mean {mean}, median {median}, p95 {p95}, max {max}",
  "crowdTrial.notMeasured": "not measured",
  "crowdTrial.calls": "draw calls",
  "crowdTrial.triangles": "triangles",
  "crowdTrial.split": "crowd {crowd}, the rest {rest}",
  "crowdTrial.people": "people L0/L1/L2/L3",
  "crowdTrial.peopleValue": "{levels} of {people}",
  "crowdTrial.today": "today's crowd",
  "crowdTrial.memory": "crowd MiB",
  "crowdTrial.memoryValue": "buffers {buffers}, textures {textures}",
  "crowdTrial.cast": "cast MiB",
  "crowdTrial.castValue": "{cast} of the limit of {limit}, all textures {all}",
  "crowdTrial.copy": "copy the result",
  "crowdTrial.copied": "copied",
  "crowdTrial.selected": "selected, copy it by hand (tap to go on measuring)",
} as const satisfies Readonly<Record<string, Message>>;

export type CrowdTrialKey = keyof typeof enCrowdTrial;
