import { expect, it } from "vitest";
import { driving, readAt } from "./traffic-drive";

/**
 * The morning rush at Rondo Dmowskiego goes round (G-2327): on this seed vehicles coming in and going round waited for each
 * other to the end of the minute, a car on Aleja Tysiąclecia stood 50 s of it.
 * The minute in thirds, each on with the run of the one before it (G-1816).
 */
const at = readAt((seed) => driving(seed, 1098, 266), [20, 40, 60]);

it.each([20, 40, 60])("nobody drives into another on it, nor stands 40 s, in the first %i s", (seconds) => {
  const { collisions, longest } = at(11, seconds);
  expect(collisions).toBe(0);
  expect(longest).toBeLessThan(40);
});
