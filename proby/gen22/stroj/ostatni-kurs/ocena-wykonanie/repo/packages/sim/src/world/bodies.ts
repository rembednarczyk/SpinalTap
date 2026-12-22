import type { BodySnapshot, CorpseDeath, EntityId, InputFrame } from "@seki/core";
import type { World } from "miniplex";
import type { DownedBody, Entity } from "./components";

/**
 * Bodies (ADR-0065, stage 3): someone knocked out, or killed in a takedown and left lying, that
 * the player can carry and hide. The state lives on the body (`downed`) and is saved with it.
 */

/** The interaction prompts of a body (keys of the content catalogs, ADR-0056). */
export const CARRY_PROMPT = "prompt.body.carry";
export const DROP_PROMPT = "prompt.body.drop";
export const HIDE_PROMPT = "prompt.body.hide";
/** The prompts of putting a body into a freezer and into a car's trunk (ADR-0119 E4). */
export const FREEZER_PROMPT = "prompt.body.freezer";
export const TRUNK_PROMPT = "prompt.body.trunk";
/** With a body on her shoulder and no room around her to put it down (G-479). */
export const NO_ROOM_PROMPT = "prompt.body.no-room";
/**
 * A dead enemy's body with its loot still in it (ADR-0119 E3): a press of the key searches it, a hold
 * of `CARRY_HOLD_SECONDS` picks it up, as does the loot panel.
 */
export const SEARCH_PROMPT = "prompt.body.search";
/** How long the key is held on a body with loot in it to pick it up rather than search it (ADR-0119, question 3). */
export const CARRY_HOLD_SECONDS = 0.4;

export type Body = Entity & { downed: DownedBody };

/** How far past a body (away from where she stood) its bag lies (G-918, ADR-0119 E1). */
export const BAG_PAST_BODY = 0.8;

/**
 * Where an enemy's bag lies by its body: past it as she sees it from `from`, so from her side the
 * body's own key (a takedown, carrying, hiding) stays nearer and the bag is reached round it; under
 * it when she stood on it. Knocked out (G-918): a bag under the body would lose every tie to it.
 * A dead one's loot is in its body (ADR-0119 E3).
 */
export const bagPastBody = (body: Entity["position"], from: DownedBody["playerAt"]): Entity["position"] => {
  const dx = body.x - from.x;
  const dz = body.z - from.z;
  const d = Math.hypot(dx, dz) || 1;
  return { x: body.x + (dx / d) * BAG_PAST_BODY, y: body.y, z: body.z + (dz / d) * BAG_PAST_BODY };
};

/** A fresh body's state: nobody has seen it, it lies where it fell; a corpse's with its death (ADR-0119). */
export const freshDowned = (playerAt: DownedBody["playerAt"], fought: boolean, dead = false, death?: CorpseDeath): DownedBody => ({
  playerAt: { ...playerAt },
  fought,
  found: false,
  reported: false,
  finder: null,
  wake: 0,
  dead,
  ...(dead && death ? { death: { ...death } } : {}),
  lookedBy: [],
  carried: false,
  hidden: false,
  frame: null,
});

/** Out of everybody's sight: on the player's shoulder or in a hiding place. */
export const stowed = (e: Entity): boolean => !!e.downed && (e.downed.carried || e.downed.hidden);

/** Takes the body out of the street's collisions (carried, hidden); `unstow` gives it back. */
export const stow = (world: World<Entity>, b: Body): void => {
  if (!b.body) return;
  b.downed.frame = b.body;
  world.removeComponent(b, "body");
};

export const unstow = (world: World<Entity>, b: Body): void => {
  const frame = b.downed.frame;
  b.downed.frame = null;
  if (frame && !b.body) world.addComponent(b, "body", frame);
};

export const bodySnapshotOf = (d: DownedBody): BodySnapshot => ({
  playerAt: { ...d.playerAt },
  fought: d.fought,
  found: d.found,
  reported: d.reported,
  dead: d.dead,
  carried: d.carried,
  hidden: d.hidden,
  ...(d.dead && d.death ? { death: { ...d.death } } : {}),
});

/**
 * What is left of someone killed (ADR-0119: of every death, its `death` with it; ADR-0065: of a
 * takedown, or shot dead while knocked out): the same id, key, chunk, look and place, with nothing
 * alive about it (no health, no mind, no weapon), so no system takes it for a character. It keeps a still velocity: the presentation follows it when
 * it is carried. One of the heat's reinforcements stays which of them it was: unkeyed, it is saved
 * by that (G-193).
 */
export const corpseOf = (e: Entity, downed: DownedBody, death?: CorpseDeath): Body => {
  const c: Body = {
    id: e.id,
    position: { ...e.position },
    prevPosition: { ...e.position },
    yaw: e.yaw,
    prevYaw: e.yaw,
    pitch: 0,
    velocity: { x: 0, y: 0, z: 0 },
    unconscious: true,
    // The report of a knock-out is the assault's (G-334): the corpse waits for its murder's own.
    downed: { ...downed, dead: true, reported: downed.dead && downed.reported, lookedBy: [], finder: null, wake: 0 },
  };
  const d = death ?? downed.death;
  if (d) c.downed = { ...c.downed, death: { ...d } };
  if (e.key) c.key = e.key;
  if (e.chunk) c.chunk = e.chunk;
  if (e.view) c.view = e.view;
  if (e.body) c.body = e.body;
  if (e.faction) c.faction = e.faction;
  if (e.security) c.security = e.security;
  // Its look comes from its type (the presentation); nothing else reads it without health.
  if (e.enemy) c.enemy = e.enemy;
  // One of the story stays (ADR-0119 E5).
  if (e.keepCorpse) c.keepCorpse = true;
  return c;
};

/**
 * Puts a saved body back onto `e`, already in the world: knocked out (or dead), carried or
 * hidden as it was. A hidden body is not drawn either: it lies inside the hiding place.
 */
export const restoreDowned = (world: World<Entity>, e: Entity, s: BodySnapshot): void => {
  if (!e.unconscious) world.addComponent(e, "unconscious", true);
  const downed: DownedBody = { ...freshDowned(s.playerAt, s.fought, s.dead, s.death), found: s.found, reported: s.reported, carried: s.carried, hidden: s.hidden };
  if (e.downed) world.removeComponent(e, "downed");
  world.addComponent(e, "downed", downed);
  const b = e as Body;
  if (e.ai) {
    e.ai.alerted = false;
    e.ai.lastKnown = null;
  }
  if (s.carried || s.hidden) stow(world, b);
  if (s.hidden && e.view) world.removeComponent(e, "view");
};

/**
 * The step's input while the player carries a body (ADR-0065): both hands are full, so no
 * weapon (no shot, no swing, no aim, no reload, no change of weapon), no ability and no
 * quickhack of the scanner, no sprint, jump or dash. A medkit and the other consumables stay.
 * Applied before every system.
 */
export const withCarry = (carrying: EntityId | null, input: InputFrame): InputFrame => {
  if (carrying === null) return input;
  return {
    ...input,
    fire: false,
    aim: false,
    reload: false,
    toggleWeapon: false,
    weaponSlot: 0,
    weaponCycle: 0,
    ability: false,
    quickhack: 0,
    sprint: false,
    jump: false,
    dash: false,
  };
};
