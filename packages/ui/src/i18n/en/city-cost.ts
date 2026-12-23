import type { Message } from "../message";

/** English texts of the city's cost trial (ADR-0079 E3b, `?koszt=`). */
export const enCityCost = {
  "cityCost.header": "city cost {run}: {quality} {image}, screen {screen}, card {card}, GPU time {gpu}",
  "cityCost.run.city": "parts",
  "cityCost.run.look": "look",
  "cityCost.run.panel": "panel",
  "cityCost.yes": "yes",
  "cityCost.no": "none",
  "cityCost.entry": "{name} {mean}{diff}, p95 {p95}, CPU {cpu} (step {step}, drawing {draw}), GPU {card}, calls {calls}, triangles {triangles}, frames {count}{image}",
  "cityCost.otherImage": ", image {image}",
  "cityCost.spread": "bases apart {spread}",
  "cityCost.long": "frames over 100 ms: {count}",
  "cityCost.longOne": "{at} s {name}: {ms} ms, CPU {cpu} (step {step}, drawing {draw}), programs {programs}{names}, buffers {buffers} ({mib} MiB), textures {textures}",
  "cityCost.part.base": "base",
  "cityCost.part.shadow": "no shadow",
  "cityCost.part.ink": "no ink and geometry buffer",
  "cityCost.part.outline": "no outline",
  "cityCost.part.post": "no full-screen effects",
  "cityCost.part.wet": "no reflections in the wet street",
  "cityCost.part.furniture": "no street furniture",
  "cityCost.part.far": "no far city",
  "cityCost.part.resolution": "half the pixels",
  "cityCost.part.simulation": "no simulation",
  "cityCost.part.ink-look": "look: ink",
  "cityCost.part.rooms-look": "look: rooms",
  "cityCost.part.towers-look": "look: towers",
  "cityCost.part.full-look": "look: full",
  "cityCost.hold": "Do not move the character or the camera, do not lock the screen",
  "cityCost.settle": "{at} of {of}: {name}, settling, {left} s",
  "cityCost.measure": "{at} of {of}: {name}, measuring, {left} s",
  "cityCost.waiting": "{at} of {of}: {name}, waiting for the game",
  "cityCost.left": "left {time}",
  "cityCost.done": "Done: copy the result",
} as const satisfies Readonly<Record<string, Message>>;

export type CityCostKey = keyof typeof enCityCost;
