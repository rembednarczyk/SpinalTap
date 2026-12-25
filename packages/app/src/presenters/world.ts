import { type DialogueInterruptReason, type EntityId, FACTIONS, TAUNT_TIME, formatClock } from "@seki/core";
import { type MessageKey, type Translate, translate } from "@seki/ui";
import type { Presenter } from "./context";
import { crashHeard, hitCue } from "./car-audio";

/** Landings from lower than this (a kerb, a stair) make no sound of their own; footsteps cover them. */
const LANDING_SOUND_DROP = 0.5;

/**
 * After a reaction toast (passers-by run, the gang warns) has gone, the same reaction stays
 * quiet this long (s of play): in a crowd that fears the player every passer-by reacts, and one
 * toast says it for all of them (G-281). While the toast is up, the others are counted on it.
 */
const REACTION_GAP = 30;

/** The world around the player: interactions, death, movement sounds, the camera, NPC reactions and time. */
/** The catalog line of a gunner's call (ADR-0089 stage 6): Hebi's street talk, everyone else's drill. */
const BARKS = {
  reload: { hebi: "world.bark.reload.hebi", drill: "world.bark.reload.drill" },
  flank: { hebi: "world.bark.flank.hebi", drill: "world.bark.flank.drill" },
} as const;

/** The catalog line of what cut a conversation short. "struck" (a car ran into her) comes with ADR-0136 stage 6. */
const INTERRUPTED = {
  damage: "world.underFire",
  gunfire: "world.shotsNearby",
  struck: "world.struckByCar",
} as const satisfies Record<DialogueInterruptReason, MessageKey>;

export const presentWorld: Presenter = ({ bus, render, audio, ui, hooks, toast, isPlayer }) => {
  // A toast is written in the language of the moment it appears (ADR-0056).
  const t: Translate = (key, params) => translate(ui.getState().settings.locale, key, params);
  const reacted = new Map<string, { at: number; id: number }>();
  const reactionToast = (key: string, title: string, text: string) => {
    const now = hooks.playSeconds?.() ?? 0;
    const last = reacted.get(key);
    const onScreen = last !== undefined && ui.getState().toasts.some((x) => x.id === last.id);
    // A load can take the clock back: the gap then counts from the load on.
    const quiet = hooks.playSeconds !== undefined && last !== undefined && now >= last.at && now - last.at < REACTION_GAP;
    if (!onScreen && quiet) return;
    reacted.set(key, { at: onScreen ? last.at : now, id: toast("reputation", title, text) });
  };
  // The shares of a crash its struck vehicle has had (ADR-0130 §5), by the striker's id, for the striker's one sound.
  const struck = new Map<EntityId, number>();
  return [
    // Jumps and landings (ADR-0021): the player's own; a step off a kerb stays silent.
    bus.on("Jumped", (e) => {
      if (isPlayer(e.entityId)) audio.play("jump");
    }),
    // Hands and boots on the ledge edge: a light landing.
    bus.on("Mantled", (e) => {
      if (isPlayer(e.entityId)) audio.play("land");
    }),
    bus.on("Landed", (e) => {
      if (!isPlayer(e.entityId) || e.drop < LANDING_SOUND_DROP) return;
      audio.play(e.hard ? "land-hard" : "land");
    }),
    bus.on("PlayerDied", () => hooks.onPlayerDied()),
    bus.on("DialogueInterrupted", (e) => {
      hooks.onDialogueInterrupted(e.reason);
      toast("system", t("world.interrupted"), t(INTERRUPTED[e.reason]));
    }),
    bus.on("InteractionStarted", (e) => {
      if (e.kind === "loot") hooks.onLoot(e.dialogueId);
      else if (e.kind === "metro") hooks.onMetro?.(e.station ?? null);
      else hooks.onDialogue(e.dialogueId);
    }),
    bus.on("NpcReacted", (e) => {
      const key = `${e.reaction}:${e.faction}`;
      if (e.reaction === "warn") reactionToast(key, t("world.hebiWarn"), t("world.hebiLetPass"));
      else if (e.reaction === "flee") reactionToast(key, t("world.fleeing"), t("world.afraid", { faction: t(FACTIONS[e.faction]) }));
      // A thug's challenge (ADR-0125 4b2b2): he says it, and with his fists up the figure taunts her as it speaks.
      else if (e.reaction === "taunt") {
        render.playEffect({ kind: "talk", entityId: e.entityId, seconds: TAUNT_TIME });
        reactionToast(key, t(FACTIONS[e.faction]), t("world.bark.taunt"));
      }
      // A gunner's call (ADR-0089 stage 6): Hebi's street talk, everyone else's drill.
      else reactionToast(key, t(FACTIONS[e.faction]), t(BARKS[e.reaction][e.faction === "hebi" ? "hebi" : "drill"]));
    }),
    bus.on("CameraModeChanged", (e) => render.setCameraMode(e.mode)),
    // A car held up by the player sounds its horn (ADR-0050).
    bus.on("VehicleHorned", () => audio.play("horn")),
    // Her own horn in the car she drives (ADR-0097), once a press.
    bus.on("VehicleHorn", () => audio.play("horn")),
    // A Tessen car on a call within her earshot (ADR-0116 stage 5c): one wail of the siren, W-3's recording (CC0).
    bus.on("PoliceSiren", () => audio.play("alarm-siren")),
    // Her car hitting a wall, a post or a car (ADR-0097 §3): a bump or a crash by the energy taken out. A crash of two
    // vehicles has a hit each (ADR-0130 §5), the struck one's first: one sound for the two shares, at the striker's.
    // Another's crash only near her (G-1827).
    bus.on("VehicleHit", (e) => {
      if (e.struck && e.other !== null) struck.set(e.other, (struck.get(e.other) ?? 0) + e.energy);
      if (e.struck) return;
      const shares = e.energy + (struck.get(e.vehicleId) ?? 0);
      struck.delete(e.vehicleId);
      if (crashHeard(e, hooks.drivingId?.() ?? null, hooks.playerAt?.() ?? null)) audio.play(hitCue(shares));
    }),
    // A parked car broken into (ADR-0097 §3): its window smashed.
    bus.on("VehicleEntered", (e) => {
      if (e.from === "parked") audio.play("car-glass");
    }),
    // The hit that wrecked the car she drives (ADR-0097 §5): its engine dies. Another's wreck, a street's vehicle's
    // too (ADR-0130 §5), is heard in its crash.
    bus.on("VehicleWrecked", (e) => {
      if (hooks.drivingId === undefined || e.vehicleId === hooks.drivingId()) audio.play("engine-stop");
    }),
    bus.on("TimeSkipped", (e) =>
      toast("system", t("world.timeSkipped", { clock: formatClock(e.clock) }), t("world.later", { hours: Math.floor(e.minutes / 60), minutes: e.minutes % 60 })),
    ),
  ];
};
