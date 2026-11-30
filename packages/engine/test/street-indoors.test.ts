import { describe, expect, it } from "vitest";
import { INTERIORS, interiorAt } from "@seki/sim";
import { SynthAudio } from "../src";
import { INDOOR_STREET_LEVEL } from "../src/audio/soundscape-clock";
import { FakeAudioContext, ManualTimer } from "./fixtures/fake-audio-context";

/**
 * The street through a room's walls (G-1048): the rain, the thunder and the traffic come through dull
 * in Alchemia's gallery and the old town's rooms, as under W-3's roof; before, only W-3 lowered them.
 */
describe("the street heard from a room (G-1048)", () => {
  const audio = () => {
    const ctx = new FakeAudioContext();
    const timer = new ManualTimer();
    const a = new SynthAudio({ createContext: () => ctx.asContext(), setInterval: timer.setInterval, clearInterval: timer.clearInterval, fetchBytes: () => Promise.reject(new Error("none")), voiceUrl: (k) => k });
    a.unlock();
    return a;
  };
  const inside = (id: string) => {
    const room = INTERIORS.find((i) => i.id === id)!.rooms[0]!;
    return { x: (room.minX + room.maxX) / 2, y: room.bottom + 1.2, z: (room.minZ + room.maxZ) / 2 };
  };

  it("lowers the street in a room and lifts it again out in the street", () => {
    const a = audio();
    const ids = INTERIORS.map((i) => i.id);
    const room = ids.find((id) => id.startsWith("alchemia")) ?? ids[0]!;
    const at = inside(room);
    expect(interiorAt(at), room).not.toBeNull();
    a.setListener({ position: at, yaw: 0, speed: 0 });
    expect(a.ambient.streetLevel).toBe(INDOOR_STREET_LEVEL);
    const street = { x: 300, y: 0, z: -81 };
    expect(interiorAt(street)).toBeNull();
    a.setListener({ position: street, yaw: 0, speed: 0 });
    expect(a.ambient.streetLevel).toBe(1);
  });

  it("lowers it in every kind of room: the gallery's, the old town's and a shop", () => {
    const a = audio();
    let checked = 0;
    for (const i of INTERIORS) {
      const at = inside(i.id);
      if (interiorAt(at)?.id !== i.id) continue;
      a.setListener({ position: at, yaw: 0, speed: 0 });
      expect(a.ambient.streetLevel, i.id).toBeLessThan(1);
      checked++;
    }
    expect(checked).toBeGreaterThan(30);
  });
});
