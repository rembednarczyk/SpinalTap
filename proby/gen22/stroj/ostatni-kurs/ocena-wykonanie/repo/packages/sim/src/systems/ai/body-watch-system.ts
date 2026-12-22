import { CIVILIAN_SIGHT, type Vec3 } from "@seki/core";
import type { DownedBody, Entity } from "../../world/components";
import type { SimContext, System } from "../../world/context";
import { eyeOf, clearSight } from "../../world/hitscan";
import { LEVEL_GAP } from "../../world/nav";
import { inCreationOrder } from "../../world/ordering";
import { disturb } from "../../world/street";
import { incapacitated } from "../../world/takedown";
import { stowed } from "../../world/bodies";
import { heldDown } from "../../world/neutralize";
import { worldTimeScale } from "../ability-system";
import { cameraSeesPoint, dropBodyCalls, report, securityAt, sendSecurity } from "../crime-system";
import { BODY_NOISE } from "../death-system";
import { gangCamera } from "../gang-witness";
import { scare } from "./civilian-ai-system";
import { TRACK_GRACE, giveLead, inSightCone } from "./ganger-perception";
import { weatherSightShare } from "./weather-sight";

/** Seconds an NPC spends at the side of someone knocked out before it comes round (ADR-0065). */
export const WAKE_TIME = 6;
/**
 * Seconds a woken body takes to get up off its chest (ADR-0125 etap 3c, Mixamo's "Getting Up"): it
 * comes round alerted but does nothing until it stands, so the picture can show it rise.
 */
export const WAKE_RISE = 3;
/** How close, metres on the ground, the NPC has to stand for the waking to count. */
export const WAKE_REACH = 2;
/** The point of a body lying on the ground that eyes and cameras look for. */
const LYING_HEIGHT = 0.3;

type Body = Entity & { downed: DownedBody };

const lyingAt = (b: Entity): Vec3 => ({ x: b.position.x, y: b.position.y + LYING_HEIGHT, z: b.position.z });

/** A civilian's body: the street takes fright, the security is not called (ADR-0065). */
const civilianBody = (b: Entity): boolean => !!b.civilian || b.faction === "civilians";

/**
 * A corpse she did not make (ADR-0119 E1: killed by an NPC, a fall, a charge of nobody's): the
 * street takes fright at it, nobody calls it in or looks for her. Without `death` (a takedown's
 * of before) it is hers.
 */
const notHers = (b: Body): boolean => b.downed.death?.byPlayer === false;

/** Free to see a body and walk over to it: awake, not fighting, not on another errand. */
const freeToLook = (ctx: SimContext, g: Entity): boolean =>
  !!g.ai && !g.ai.alerted && !g.ai.victim && !g.downed && !incapacitated(ctx, g) && (g.health?.current ?? 1) > 0;

/** Does this AI see the body: its sight range (shorter in fog and smog, ADR-0112), its cone (or right next to it, ADR-0069), a clear line. */
const aiSeesBody = (ctx: SimContext, g: Entity, b: Entity): boolean => {
  if (!g.ai || (g.hackFx?.blind ?? 0) > 0) return false;
  const distance = Math.hypot(b.position.x - g.position.x, b.position.z - g.position.z);
  if (distance > g.ai.aggroRange * weatherSightShare(ctx)) return false;
  if (!g.ai.alerted && !inSightCone(g, b.position.x, b.position.z, distance)) return false;
  return clearSight(ctx.world, eyeOf(g), lyingAt(b));
};

const civilianSeesBody = (ctx: SimContext, c: Entity, b: Entity): boolean =>
  !c.unconscious &&
  (c.health?.current ?? 1) > 0 &&
  Math.hypot(b.position.x - c.position.x, b.position.z - c.position.z) <= CIVILIAN_SIGHT &&
  clearSight(ctx.world, eyeOf(c), lyingAt(b));

/** Where the search starts: the heat's last known position while it is up, else where she stood. */
const searchFrom = (ctx: SimContext, b: Body): Vec3 => {
  const heat = ctx.state.domain.heat;
  return heat.level > 0 && heat.lastKnown ? heat.lastKnown : b.downed.playerAt;
};

/** `finder` noticed the body: BodyFound, the street's fright once, the security's call once. */
const found = (ctx: SimContext, b: Body, finder: Entity, channel: "patrol" | "camera" | null): void => {
  ctx.bus.emit("BodyFound", { body: b.id, finder: finder.id });
  if (!b.downed.found) {
    b.downed.found = true;
    disturb(ctx, "body", b.position, BODY_NOISE, b.id);
  }
  if (!channel || b.downed.reported || civilianBody(b) || notHers(b)) return;
  b.downed.reported = true;
  const at = searchFrom(ctx, b);
  // Taken down in a fight it was no crime (ADR-0029): the security comes to look, no report, no heat.
  if (b.downed.fought) {
    sendSecurity(ctx, securityAt(ctx, b.position), at);
    return;
  }
  const player = ctx.world.with("player").first;
  // A dead body is a murder (ADR-0029), someone knocked out an assault.
  report(ctx, b.downed.dead ? "murder" : "assault", channel, finder.id, player?.id ?? 0, at, b.id);
  dropBodyCalls(ctx, b.id);
};

/** A civilian of the street (a passer-by, one on its daily plan) calm enough to stop and help. */
const calmCivilian = (ctx: SimContext, c: Entity): boolean =>
  !!c.civilian && !c.downed && !incapacitated(ctx, c) && (c.health?.current ?? 1) > 0 && (c.civilian.crowd?.state ?? "calm") === "calm";

/** At its side, on its floor: nobody wakes a body through a ceiling (G-1895). */
const near = (a: Entity, b: Entity): boolean =>
  Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z) <= WAKE_REACH && Math.abs(a.position.y - b.position.y) < LEVEL_GAP;

/** Its lead is this very body, as a finder's is (a load forgets the finder but keeps its lead). */
const ledTo = (g: Entity, b: Entity): boolean => {
  const lead = g.ai?.lastKnown;
  return !!lead && lead.x === b.position.x && lead.y === b.position.y && lead.z === b.position.z;
};

/**
 * The finder still on its way or at the side: awake, free and in the world; a civilian also still
 * calm by the body (the civilian AI holds it still while it is a body's finder).
 */
const finderOf = (ctx: SimContext, b: Body, ais: readonly Entity[], civilians: readonly Entity[]): Entity | null => {
  const id = b.downed.finder;
  if (id === null) return null;
  const g = ais.find((e) => e.id === id);
  if (g) return freeToLook(ctx, g) ? g : null;
  const c = civilians.find((e) => e.id === id);
  return c && calmCivilian(ctx, c) && near(c, b) ? c : null;
};

/**
 * The first free AI that sees the body walks over to it; the district's security calls it in.
 * With none, a calm civilian that comes by within `WAKE_REACH` stops to help.
 */
const lookForFinder = (ctx: SimContext, b: Body, ais: readonly Entity[], civilians: readonly Entity[]): Entity | null => {
  const fresh = (e: Entity): boolean => e !== b && !b.downed.lookedBy.includes(e.id);
  const g = ais.find((e) => fresh(e) && freeToLook(ctx, e) && aiSeesBody(ctx, e, b));
  const c = g ? undefined : civilians.find((e) => fresh(e) && calmCivilian(ctx, e) && near(e, b) && civilianSeesBody(ctx, e, b));
  const finder = g ?? c;
  if (!finder) return null;
  b.downed.finder = finder.id;
  b.downed.wake = 0;
  found(ctx, b, finder, g && g.faction === securityAt(ctx, b.position) ? "patrol" : null);
  // Its own lead is the body, whatever the call sent the others to; one on its way goes on, its time there too.
  if (g && !ledTo(g, b)) giveLead(g, b.position);
  return finder;
};

/** A camera of the security seeing the body is a witness (a gang's calls no police, decision 1A of 16.12); a civilian seeing it first runs and makes the street look. */
const watchFromAfar = (ctx: SimContext, b: Body): void => {
  if (!b.downed.reported && !civilianBody(b)) {
    const at = lyingAt(b);
    const security = securityAt(ctx, b.position);
    const cam = inCreationOrder(ctx.world.with("device")).find((c) => !gangCamera(c, security) && cameraSeesPoint(ctx, c, at));
    if (cam) {
      found(ctx, b, cam, "camera");
      return;
    }
  }
  if (b.downed.found) return;
  const c = inCreationOrder(ctx.world.with("civilian")).find((e) => e !== b && civilianSeesBody(ctx, e, b));
  if (!c) return;
  found(ctx, b, c, null);
  scare(ctx, c, "fleeing", b.position);
};

/** Comes round alerted, knowing where the player stood when she took it down. */
const wake = (ctx: SimContext, b: Body, finder: Entity): void => {
  const { playerAt } = b.downed;
  const lead = searchFrom(ctx, b);
  ctx.world.removeComponent(b, "downed");
  ctx.world.removeComponent(b, "unconscious");
  ctx.world.addComponent(b, "rising", WAKE_RISE);
  if (b.ai) {
    b.ai.alerted = true;
    b.ai.lastKnown = { ...playerAt };
    // Past the grace of tracking her by ear: it goes for the place it remembers.
    b.ai.lost = TRACK_GRACE;
    b.ai.search = 0;
  }
  scare(ctx, b, "fleeing", playerAt);
  // The finder starts the search from the player's last known position; a civilian walks on.
  giveLead(finder, lead);
};

/**
 * At the side of a dead body (stage 3), or with no way to any (G-1895): nothing to wake. The finder starts the search from the
 * player's last known position and leaves the body to the next one, who has not looked at it
 * yet (a patrol of the security still reports it after a passer-by); a civilian walks on. At a
 * corpse she did not make (ADR-0119) it looks for nobody.
 */
const lookedAt = (ctx: SimContext, b: Body, finder: Entity): void => {
  b.downed.finder = null;
  b.downed.wake = 0;
  b.downed.lookedBy = [...b.downed.lookedBy, finder.id];
  if (!notHers(b)) giveLead(finder, searchFrom(ctx, b));
};

/** The finder walks to the body (back to it after any other lead) and wakes it after `WAKE_TIME`; with no way there it gives it up. */
const tend = (ctx: SimContext, b: Body, finder: Entity, dt: number): void => {
  // One that keeps to its floor (W-3's shift manager, G-929) does not go down to a body off it: it
  // has called it in, looks from where it stands and leaves the body to the next one, as at a corpse.
  if (finder.ai?.keepsFloor && Math.abs(b.position.y - finder.position.y) >= LEVEL_GAP) {
    lookedAt(ctx, b, finder);
    return;
  }
  if (finder.ai && !finder.ai.lastKnown) giveLead(finder, b.position);
  if (!near(finder, b)) {
    // Looking round without having got to it (G-1890): no way there. It leaves the body to the next
    // one and does not come back to it, or its lead given anew would have it try for good (G-1895).
    if (ledTo(finder, b) && (finder.ai?.search ?? 0) > 0) lookedAt(ctx, b, finder);
    return;
  }
  // A neutralized mark (decision of 13.12) is held down as if tied up: looked at, as a corpse is, not woken.
  if (b.downed.dead || heldDown(ctx, b)) {
    lookedAt(ctx, b, finder);
    return;
  }
  b.downed.wake += dt;
  if (b.downed.wake >= WAKE_TIME - 1e-6) wake(ctx, b, finder);
};

/** The woken get up (`WAKE_RISE`): standing, they are back in the game. */
const getUp = (ctx: SimContext, dt: number): void => {
  for (const e of inCreationOrder(ctx.world.with("rising"))) {
    const left = e.rising - dt;
    if (left > 1e-6) e.rising = left;
    else ctx.world.removeComponent(e, "rising");
  }
};

/**
 * The knocked out (ADR-0065): an AI that sees one walks over (BodyFound), calls the security in
 * when it is the district's own, and wakes it after `WAKE_TIME` at its side; with no AI about, a
 * calm civilian that comes within `WAKE_REACH` stops and wakes it the same way. A camera that
 * sees one reports it; a civilian that sees one runs and the street around takes fright (next
 * step), as at a death. A civilian's body brings no heat, nor does one taken down in a fight
 * (the security only comes to look). A dead body (stage 3) is reported as a murder and woken by
 * nobody: its finder looks at it and starts the search. Every death leaves one (ADR-0119 E1); a
 * corpse she did not make (`death.byPlayer` false) only scares the street, with no call or search. A body carried or hidden is seen by
 * nobody. After the crime system, so a witness's report of the takedown comes first. No
 * randomness: everything in creation order.
 */
export const bodyWatchSystem: System = {
  name: "body-watch",
  run(ctx) {
    const dt = ctx.dt * worldTimeScale(ctx);
    getUp(ctx, dt);
    const bodies = inCreationOrder(ctx.world.with("downed"));
    if (bodies.length === 0) return;
    const ais = inCreationOrder(ctx.world.with("ai"));
    const civilians = inCreationOrder(ctx.world.with("civilian"));
    for (const b of bodies) {
      // On the player's shoulder or in a hiding place nobody sees it (stage 3).
      if (stowed(b)) continue;
      let finder = finderOf(ctx, b, ais, civilians);
      if (!finder) {
        b.downed.finder = null;
        b.downed.wake = 0;
        finder = lookForFinder(ctx, b, ais, civilians);
      }
      watchFromAfar(ctx, b);
      if (finder) tend(ctx, b, finder, dt);
    }
  },
};
