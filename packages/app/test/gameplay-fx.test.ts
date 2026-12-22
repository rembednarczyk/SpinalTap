import { type DomainEvents, type EntityId, EventBus } from "@seki/core";
import { beforeEach, describe, expect, it } from "vitest";
import { type GameplayFxSink, bindGameplayFx } from "../src/presenters/gameplay-fx";

/** The simulation's events to the effects over the whole frame, out of `main.tsx` (god object hunt 22.12, H8). */

const HER = 1 as EntityId;
const HIM = 2 as EntityId;
const at = { x: 1, y: 2, z: 3 };
const to = { x: 4, y: 5, z: 6 };

let bus: EventBus<DomainEvents>;
let calls: unknown[][];
let player: EntityId | undefined;

beforeEach(() => {
  bus = new EventBus<DomainEvents>();
  calls = [];
  player = HER;
  const sink: GameplayFxSink = {
    gameplayFx: (e) => calls.push(["fx", e]),
    setScanFocus: (id, kind) => calls.push(["focus", id, kind]),
  };
  bindGameplayFx(bus, sink, () => player);
});

describe("bindGameplayFx", () => {
  const hit = (targetId: EntityId, amount: number): void =>
    bus.emit("DamageDealt", { sourceId: HIM, targetId, amount, critical: false, zone: "torso", at });

  it("shows a hit on the player alone, whoever the player is now", () => {
    hit(HIM, 5);
    hit(HER, 7);
    player = HIM;
    hit(HER, 8);
    hit(HIM, 9);
    player = undefined;
    hit(HIM, 10);
    expect(calls).toEqual([["fx", { kind: "player-hurt", amount: 7 }], ["fx", { kind: "player-hurt", amount: 9 }]]);
  });

  it("shows an upload's start and its landing", () => {
    bus.emit("QuickhackStarted", { hackId: "ping", targetId: HIM, upload: 1, ram: 2 });
    bus.emit("QuickhackApplied", { hackId: "ping", targetId: HIM, duration: 3 });
    expect(calls).toEqual([["fx", { kind: "quickhack", phase: "started" }], ["fx", { kind: "quickhack", phase: "applied" }]]);
  });

  it("passes on the heat's level and whether they search, down to none", () => {
    bus.emit("HeatChanged", { level: 2, previous: 0, searching: true, lastKnown: at, searchLeft: 9 });
    bus.emit("HeatChanged", { level: 0, previous: 2, searching: false, lastKnown: null, searchLeft: 0 });
    expect(calls).toEqual([["fx", { kind: "heat", level: 2, searching: true }], ["fx", { kind: "heat", level: 0, searching: false }]]);
  });

  it("passes on the scanner's focus and its end", () => {
    bus.emit("ScanFocusChanged", { targetId: HIM, kind: "camera" });
    bus.emit("ScanFocusChanged", { targetId: null });
    expect(calls).toEqual([["focus", HIM, "camera"], ["focus", null, undefined]]);
  });

  it("shows a dash where it began and a bullet sent back along its way", () => {
    bus.emit("Dashed", { entityId: HER, air: true, at });
    bus.emit("ProjectileReflected", { defenderId: HER, attackerId: HIM, at, to, hitEntity: HIM });
    expect(calls).toEqual([["fx", { kind: "dash", entityId: HER, at, air: true }], ["fx", { kind: "reflect", defenderId: HER, at, to }]]);
  });
});
