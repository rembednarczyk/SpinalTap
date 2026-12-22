import { describe, expect, it } from "vitest";
import { INTERIORS, METRO_ENTRANCES, interiorAt } from "@seki/sim";
import { SynthAudio } from "../src";
import { INDOOR_STREET_LEVEL, METRO_STREET_LEVEL, streetLevelAt } from "../src/audio/soundscape-clock";
import { W3_STREET_LEVEL } from "../src/audio/w3-sound-map";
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

  it("lowers the street to a murmur in the metro's car and lifts it again on arrival, wherever her last pose was", () => {
    const a = audio();
    const street = { x: 300, y: 0, z: -81 };
    a.setListener({ position: street, yaw: 0, speed: 0 });
    expect(a.ambient.streetLevel).toBe(1);
    a.setMetroRide(true);
    expect(a.ambient.streetLevel).toBe(METRO_STREET_LEVEL);
    // A pose during the ride (the picture's last one, the platform) keeps the car's level.
    a.setListener({ position: street, yaw: 0, speed: 0 });
    expect(a.ambient.streetLevel).toBe(METRO_STREET_LEVEL);
    a.setMetroRide(false);
    expect(a.ambient.streetLevel).toBe(1);
    expect(METRO_STREET_LEVEL).toBeLessThan(INDOOR_STREET_LEVEL);
  });

  // G-1061: the stations' halls under their pavilions played the full street, louder than the platform below.
  it("lowers the street in every metro station's hall, and not on the street before its pavilion", () => {
    const a = audio();
    expect(METRO_ENTRANCES.length).toBeGreaterThan(3);
    for (const e of METRO_ENTRANCES) {
      a.setListener({ position: { ...e.arrival }, yaw: 0, speed: 0 });
      expect(a.ambient.streetLevel, `${e.station} ${e.label}`).toBe(INDOOR_STREET_LEVEL);
      a.setListener({ position: { ...e.door, y: e.street }, yaw: 0, speed: 0 });
      expect(a.ambient.streetLevel, `${e.station} ${e.label} street`).toBe(1);
    }
  });

  it("keeps W-3's own levels in its hall, basement and Tessen's office, a room of the list too", () => {
    const office = inside("tessen-office");
    expect(interiorAt(office)).not.toBeNull();
    const pose = { position: office, yaw: 0, speed: 0 };
    expect(streetLevelAt(pose, "office")).toBe(W3_STREET_LEVEL.office);
    expect(streetLevelAt(pose, "hall")).toBe(W3_STREET_LEVEL.hall);
    expect(streetLevelAt(pose, "basement")).toBe(W3_STREET_LEVEL.basement);
    expect(streetLevelAt(pose, "outside")).toBe(INDOOR_STREET_LEVEL);
  });
});

