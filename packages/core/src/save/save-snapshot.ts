import type { Vec3 } from "../math/vec3";
import type { DifficultyProfile } from "../difficulty/difficulty";
import type { DomainState } from "../state/domain-state";
import type { Contract } from "../contracts/contracts";
import type { EnemyTypeId } from "../items/enemies";
import type { DriveInput } from "../ports/input-port";
import type { VehicleModel } from "../ports/types";
import type { CorpseDeath } from "./corpse-death";
import type { MeleeMove } from "../combat/melee";

/**
 * v70: who sits in Tessen's cars on calls (G-1391) and how far up their doors are (G-1295), `seats` and `doors`
 * of `police.units[]`, optional: an older save's are told on loading by who of a crew is out of its car or at its doors.
 * v69: a heavy blow or a kick under way (`MeleeSnapshot.move`), the attack button's hold
 * (`MeleeSnapshot.hold`) and the player's sidestep dodge (`StanceSnapshot.dodge`, ADR-0125 4b1),
 * all optional: an older save has none of them under way.
 * v67: a body woken from a knockout and getting up off its chest (`EntitySnapshot.rising`, seconds
 * left, ADR-0125 etap 3c), optional: an older save's woken are on their feet.
 * v66: bodies stowed for good (ADR-0119 E4): a body put into a hiding place leaves the world and
 * its place is taken for good, a flag (`stowed:<x,y,z>` of the spot, `stowed:trunk:<place>` of a
 * parked car) or a car's `trunk`; one knocked out dies of it. An older save's hidden bodies
 * (`downed.hidden`) become their spots' flags, a keyed one knocked out `dead:<key>` too.
 * v65: a dead enemy's loot left by its body cleared away before it was searched lies in a takeaway
 * bag (`LootContainer.style` "takeaway", ADR-0119 E3 part 4), optional; an older save's lies in an
 * ordinary bag.
 * v64: the player's dodge roll and its cooldown (`StanceSnapshot.roll`, ADR-0126), optional.
 * v63: the difficulty's `parryWindow` (ADR-0066 stage 3); an older preset gets its preset's, any
 * other profile 1.
 * v62: a dead enemy's loot lies in its body (`LootContainer.body`, its key, ADR-0119 E3 part 2),
 * optional; an older save has its loot in bags on the ground.
 * v61: the weapon a dead enemy let fall lies as a container of its own (`LootContainer.style`
 * "weapon", ADR-0119 E3), optional; an older save has none (its fallen weapons were only drawn).
 * v60: a patrol car's crew at its doors (ADR-0116 stage 5b2): each getting out or in with the clip
 * of getting out or in (`acts`: its key, its side, the clip's kind and time, and the spot it still
 * steps onto before getting in). An older save has
 * none at the doors, written as no `acts`: the migration changes only the version.
 * v59: Tessen's patrol cars on calls (ADR-0116 stage 5b, G-1211): the calls not yet answered and
 * the units on theirs (`police`), each with its stage, its way and where along it, its counters,
 * its body as a car's (absent with none) and its crew's keys (`security:<n>@<since>`, G-202). The
 * patrols on their beats are not saved: their timetable is the seed's and the clock's. An older
 * save has none out, an empty list, written as no `police` at all: the migration changes only the version.
 * v58: a parked car she took is named by its place in every flag (`parked-taken:<x,z>`, G-978,
 * ADR-0115 v58): the flags of an older save that name it by its index in the list of that time
 * (`parked-taken:<n>`, 21.11-26.11) get its place from a frozen table, and one the table does
 * not know is dropped. The simulation reads places only.
 * v57: an overturned car (G-1158): a saved car's seconds lying still (`overturned`), its turn
 * back onto its wheels under way (`righting`) and its turns since it last stood (`rightings`), all
 * optional. An older save's cars have none: one lying waits the lying out anew, as before.
 * v56: every death leaves a corpse (ADR-0119 E1): a dead body's `death`, its cause, tick and
 * whether the player dealt it. An older save's dead bodies (all of a takedown, or shot while
 * knocked out) get the takedown's, at tick 0 and the player's.
 * v55: Tessen's patrol car among the player's cars (ADR-0116 stage 3): a saved car's model may be
 * `tessen-hover`, with its repulsors, its air brake and its locator, all optional. An older save has none.
 * v54: the daily plan in force of a character with variants (ADR-0108 stage 1), optional (`plan`):
 * one waiting to change out of sight keeps waiting. An older save takes the flags' plan, as before.
 * v53: a car's damage (ADR-0097 §5), optional on each saved car (`damage`, 0..1); an older save's cars are whole.
 * v52: the player's cars (ADR-0097), optional (`cars`): the one she drives and those she left
 * standing, each with its body's whole state, so a loaded game drives on as the saved one would.
 * An older save has none: she loads on foot, as before.
 * v50: Hebi's stash in the air-raid shelter under Alchemia's T2 (ADR-0074 stage 5d2); an older
 * save drops the lookout, a running retrieval's crew and crate and whoever was kept on the stash's
 * old ground by the Arkady: the content brings them back where they are now.
 * v49: the street's crimes in progress (ADR-0091 stage 5), `domain.streetCrimes`; an older save
 * gets the board of its clock with nothing done.
 * v48: the gangs' grudge and provocation per district (ADR-0091 stage 2), `domain.gangStandings`;
 * an older save gets none: every gang calm everywhere.
 * v44: the player's step onto a ladder's rungs in progress (G-913), optional (`stance.ladderSettle`):
 * an older save made in it loads hanging where she was, as before.
 * v43: the last shot at the player (G-901), optional: its tick and the key of who fired it. The
 * street takes her shot in the 3 s after it for self-defence; an older save loads with none, as before.
 * v42: W-3's loud way (ADR-0082 stage 3b): the contract's `charges`, `planting`, `fuseTick`,
 * `detonated` and `alarmTick`, optional; the hunt and the wrecks are plain flags.
 * v41: what a fight leaves between two steps (G-883), optional: an entity's velocity and its blow
 * in progress (`velocity`, `melee`), and the player's posture, gun, time in the air and dash
 * (`stance`). An older save loads as before, everyone at rest.
 * v40: the sabotage of W-3 (ADR-0082 stage 3): the contract's `route` and `seenLeaving`, optional;
 * an entity's quickhack effects still running (`hackFx`, G-882), optional.
 * v39: the docks rebuilt as Tessen's sector W-3 (ADR-0082 stage 1): no new fields, but an older
 * save may have the player on the docks' ground (the yard, the warehouse's roof, the crane, the
 * pier) or on the public strip whose terrain came back up; the migration wakes her on the strip by
 * the metro, lays the bodies and bags left there by her, drops the docks' people (they come back
 * at their new places) and calls a running escort off without a penalty (`w3:escort-retired`).
 * v38: a chasing ganger's walk keeps the next wide way being made for it, its goal and the step it
 * is ready at (`walk.chaseNext`, optional, G-643).
 * v37: a chasing ganger's walk keeps the goal of its wide way round a long barrier (`walk.chase`,
 * optional, G-625).
 * v36: P-1 under Alchemia's car park (ADR-0074 stage 4): no new fields, but an older save may have
 * the player on the ground its ramp's trench and its stair core's house took; the migration wakes
 * her on the car park by the ramp's top with the bags left there, and drops Sachiko's state (her
 * counter turned to the door from P-1).
 * v35: the triangular pavilion on the corner of Bajkowskiego and Lubartowska (ADR-0074 stage 3): no
 * new fields, but an older save has the Hebi bag by Ren on the food hall's green roof and Ren's
 * state there, and may have the player on the ground the pavilion stands on; the migration moves
 * the bag onto the pavilion's roof, drops Ren (he comes back up there) and wakes the player by the
 * foot of its ladder.
 * v34: the lower square T2 before the rebuilt Arkady (ADR-0074 stage 2): no new fields, but an older
 * save may have the player in the Hebi hollow or on the ground the square levelled; the migration
 * wakes her on T2, moves the overpass bag before the Arkady's arches and the bags on the square onto
 * T2, and drops the people there (the lookout comes back under the arches).
 * v33: Alchemia rebuilt by the investor's plan (ADR-0074 stage 1): no new fields, but an older save
 * may have the player in the old hall, its stalls, lift or roof terrace, or on ground the food hall
 * and its terraces changed; the migration wakes her on T1 in front of the food hall, drops the
 * market's people (they come back at their units) and moves the roof stash by Ren on the green roof.
 * v32: the tier and level of an installed cyberdeck (`character.implantGrades`, optional), and a
 * level on a cyberdeck in the bag and in the loot bags (decision of 6.11 after ADR-0059 stage 6).
 * v31: the player's style and bad luck (ADR-0059 stage 6): `progression.style` (the last fights,
 * at most `STYLE_WINDOW`) and `progression.unlucky` (rolled pieces in a row below rare); an older
 * save gets no fights and a count of 0.
 * v30: the market moved from Aleja Tysiąclecia to Alchemia (ADR-0063 stage 6): no new fields, but an
 * older save may have the player, the market's people and its stashes where the market stood; the
 * migration wakes her on the avenue and sends them to their places in Alchemia.
 * v29: item level and traits (ADR-0059): every weapon and garment, in the bag and in a loot bag,
 * has a level 1..30, an epic or legendary one its traits; an older save's pieces get the level of
 * their tier (common 1, uncommon 3, rare 5, unique the player's level).
 * v28: the bodies of a won mugging's muggers (G-233), who are in no content table and none of the
 * heat's; an older save has none, they were gone on loading as before.
 * v27: a walking NPC's stuck check (ADR-0025, G-208): where its current stretch began, until when
 * it gets round the obstacle, the side it leans to and its repath; an older save has every NPC
 * starting a new stretch, as it loaded before.
 * v26: each of the heat's reinforcements with the tick it came in at (G-202), so a quickhack on
 * it pays XP once; an older save's ones are taken as come in at the save's tick.
 * v25: an NPC's gun mid-fight (rounds left, reload, draw, bloom) and a sniper's aim, rest or
 * perch (G-185); an older save has every NPC with a full magazine and every sniper idle.
 * v24: an AI pinned in the world while its chunk sleeps (G-188) is marked with its time outside
 * every loaded chunk; an older save has none marked, its pinned AIs loaded by their alert as before.
 * v23: the heat's reinforcements (G-179), who are in no content table, with how many came in and
 * the wait for the next one; an older save has none, its reinforcements gone on loading as before.
 * v22: the contract whose people are still in the world after it ended (G-178), failed or paid,
 * until the next is taken, and the jobs replaced by a newer one while some of their people are
 * still about; an older save has none, their guards gone on loading as before.
 * v21: how sure a guard is that it saw someone (G-174), while it is not sure yet; an older save
 * has every guard calm.
 * v20: a difficulty profile asked for in a fight, waiting for its end (G-171); an older save has
 * none waiting.
 * v19: bodies (ADR-0065): the knocked out and the dead of a takedown lie where they were left,
 * carried by the player or hidden; an older save has none.
 * v18: the difficulty profile (ADR-0066); older saves play on "normal".
 * v17: character progression (ADR-0059): XP, level, attributes, perks and the points to spend.
 * v16: Kaito is at the Neon Koi counter from the start (G-034): no new fields, but a save from
 * before the first conversation remembered him by the chair in the clinic.
 * v15: the world is Lublin (ADR-0045): no new fields, but every position of an older save is in
 * the old city's coordinates; the migration wakes the player in Mori's clinic again.
 * v14: automatic doors that are not shut and at rest (ADR-0038).
 * v13: buffs, capacity shards and the disguise (ADR-0033).
 * v12: a metro ride in progress, the street encounters played (ADR-0034); the contract's variation
 * and hooks found are optional fields of the contract log.
 * v11: heat, the cyberdeck (RAM, upload) and the contract's debrief counters (ADR-0029).
 * v10: Tessen's standing in the reputation (the docks, ADR-0024), after v9's act II state
 * (Kagami's standing and the act II ending, ADR-0023) and the inventory of v8 (ADR-0015).
 */
export const SAVE_SCHEMA_VERSION = 70;

/** Serializable state of one dynamic entity. Static level geometry is rebuilt from content. */
export interface EntitySnapshot {
  readonly key: string;
  readonly position: Vec3;
  readonly yaw: number;
  readonly pitch: number;
  readonly hp: number | null;
  /**
   * The maximum health of an enemy toughened by the difficulty (ADR-0066), when it differs from
   * the content's own; loaded, the enemy keeps the same share of its maximum then.
   */
  readonly maxHp?: number;
  readonly cooldown: number;
  /** AI alert state; false for non-AI entities. */
  readonly alerted: boolean;
  /**
   * Where an AI last saw the player and the seconds it still looks around there (ADR-0029).
   * A negative `search` is the seconds an unalerted one has got nowhere on its way there (G-1890).
   * Optional: absent for everyone who is not looking for the player.
   */
  readonly lastKnown?: Vec3;
  readonly search?: number;
  /** Seconds out of its sight while alerted. Negative, for an unalerted one: the way it turns back to, rad (G-2079). */
  readonly lost?: number;
  /**
   * How sure a guard is that it saw the player (or saw through her disguise), 0..1 (G-174): it
   * fills over several steps, so a load must not start it from 0. Absent when 0.
   */
  readonly suspicion?: number;
  /**
   * An AI in the world while its chunk sleeps (G-188): seconds it has spent outside every loaded
   * chunk, 0 in a loaded one. Absent for everyone else, so a loaded game tells it from a sleeper.
   */
  readonly away?: number;
  /** Woken from a knockout, seconds left getting up (ADR-0125 etap 3c, v67): it does nothing meanwhile. Absent for everyone else. */
  readonly rising?: number;
  /** Knocked out, or killed in a takedown and left lying (ADR-0065). Absent for everyone else. */
  readonly downed?: BodySnapshot;
  /** Its fight is already in the player's style (ADR-0059, stage 6). Absent until then. */
  readonly fought?: true;
  /** An NPC's gun not at rest with a full magazine (G-185). Absent for the player and at rest. */
  readonly gun?: GunSnapshot;
  /** A sniper's state (G-185): it may be about to fire. Absent for everyone else. */
  readonly sniper?: SniperSnapshot;
  /** A gunner's burst and sidestep (ADR-0089 stage 3, v45). Absent until it first fought. */
  readonly tactic?: TacticSnapshot;
  /** A walking NPC's stuck check (G-208). Absent for one that never walked since it was made. */
  readonly walk?: WalkSnapshot;
  /**
   * Quickhack effects still running, seconds left (G-882, v40): a camera rebooted stays blind
   * through a save. Absent when none runs.
   */
  readonly hackFx?: { readonly pinged: number; readonly blind: number; readonly crippled: number };
  /** Its velocity (G-883, v41): a fleeing civilian keeps its course, the player her speed in the air. Absent at rest. */
  readonly velocity?: Vec3;
  /** Its blow in progress, its guard or its stagger (ADR-0019, G-883, v41). Absent at rest. */
  readonly melee?: MeleeSnapshot;
  /** The player's posture, gun and time in the air (G-883, v41). The player only. */
  readonly stance?: StanceSnapshot;
  /** A daily plan with variants (ADR-0108, v54): the one in force, -1 its own, else its variant's index. Absent: the flags'. */
  readonly plan?: number;
}

/**
 * A character's melee between two steps (ADR-0019, G-883): the swing, the combo, the guard, the
 * stagger, the parry and the knockback, so a loaded game strikes when the saved one would.
 */
export interface MeleeSnapshot {
  readonly phase: "idle" | "windup" | "recovery";
  /** Seconds left of the phase. */
  readonly timer: number;
  /** Index of the strike in the weapon's combo. */
  readonly strike: number;
  /** Seconds left in which the next strike follows on. */
  readonly combo: number;
  readonly queued: boolean;
  readonly stagger: number;
  /** The stagger is a parry's (a takedown from any side). */
  readonly stunned: boolean;
  readonly guard: boolean;
  readonly parry: number;
  readonly parryCooldown: number;
  /** The push of the last blow taken, m/s, and its seconds left. */
  readonly knock: { readonly x: number; readonly z: number; readonly time: number };
  /** The blow under way is a heavy one or a kick, not the combo's (ADR-0125 4b1, v69). */
  readonly move?: MeleeMove;
  /** Seconds the player's attack button has been held (ADR-0125 4b1, v69). */
  readonly hold?: number;
}

/**
 * The player between two steps (G-883): transient until v41 (ADR-0016), so a game saved crouched,
 * mid-reload, mid-jump or mid-dash went on otherwise after loading (she fired at once).
 */
export interface StanceSnapshot {
  /** The crouch held, and how far down she is, 0..1. */
  readonly crouched: boolean;
  readonly crouch: number;
  readonly sprinting: boolean;
  /** Aiming down sights held, and how far the sights are up, 0..1. */
  readonly aiming: boolean;
  readonly aim: number;
  /** Her gun: put away, seconds left of the reload and of the draw, and the spread of recent shots. */
  readonly holstered: boolean;
  readonly reloading: number;
  readonly drawing: number;
  readonly bloom: number;
  /** Vertical speed in the air, m/s, and the highest feet height of the time in it (ADR-0021). */
  readonly fall?: number;
  readonly airPeak?: number;
  /** Seconds left of the slow walk after a hard landing. */
  readonly landing?: number;
  /** Coyote time and a jump pressed too early, seconds left. */
  readonly jump?: { readonly coyote: number; readonly buffer: number };
  /** The dash and the deflection (ADR-0033). */
  readonly perks?: PerkSnapshot;
  /** Her step onto a ladder's rungs, under way (G-913, v44). Absent on the rungs and off them. */
  readonly ladderSettle?: LadderSettleSnapshot;
  /** Her dodge roll under way or its cooldown (ADR-0126, v64): `t` seconds in, along `dir`. Absent once the cooldown is over. */
  readonly roll?: { readonly t: number; readonly dir: { readonly x: number; readonly z: number }; readonly cooldown: number };
  /** Her sidestep dodge under way or its cooldown (ADR-0125 4b1, v69), as `roll`. */
  readonly dodge?: { readonly t: number; readonly dir: { readonly x: number; readonly z: number }; readonly cooldown: number };
}

/**
 * The 0.3-0.6 s of a grab of a ladder (ADR-0021, G-913): from where she stood (`from`, facing
 * `fromYaw`) to her hold at feet height `y`, swinging over the edge first (`over`, from the top),
 * `t` of `duration` seconds gone. Loaded, she goes on with it as the game saved from.
 */
export interface LadderSettleSnapshot {
  readonly ladder: string;
  readonly from: Vec3;
  readonly fromYaw: number;
  readonly y: number;
  readonly over: boolean;
  readonly duration: number;
  readonly t: number;
}

/** The dash, its cooldown, the stamina and the second heart's wait (ADR-0033). */
export interface PerkSnapshot {
  readonly dash: number;
  readonly dashDir: { readonly x: number; readonly z: number };
  readonly dashCooldown: number;
  readonly airDash: boolean;
  readonly dashFlight: boolean;
  readonly iframes: number;
  readonly stamina: number;
  readonly secondHeart: number;
}

/**
 * The stuck check of a walking NPC (ADR-0025, G-208): it takes the way around in other steps
 * when a load starts it afresh. Ticks are the save's own `tick`'s.
 */
export interface WalkSnapshot {
  /** Where it stood when the current stretch began, and the tick then, before the save's. */
  readonly x: number;
  readonly z: number;
  readonly since: number;
  /** It is getting unstuck until this tick, at most `MOST_UNSTICK_STEPS` past the save's. */
  readonly unstickUntil: number;
  /** The side it leans to while getting unstuck. */
  readonly side: 1 | -1;
  /** The repath made when it got stuck: from where, to where, round which characters (at most `MOST_AVOIDED`). */
  readonly plan?: WalkPlanSnapshot;
  /** The goal of a chase's wide way round a long barrier (v37, G-625). */
  readonly chase?: Vec3;
  /** The next one being made, and the tick it is ready at, at most `MOST_PLAN_STEPS` past the save's (v38, G-643). */
  readonly chaseNext?: { readonly goal: Vec3; readonly ready: number };
}

/**
 * The longest a walker gets unstuck for, in steps (ADR-0025, G-208): a minute, far past its 1.2 s
 * at the slowest time of the overdrive. A save's `unstickUntil` is no further past its `tick`.
 */
export const MOST_UNSTICK_STEPS = 3600;

/**
 * The longest a chase waits for its next wide way, in steps (G-643): ten seconds, past the some
 * thirty steps a wide raster and its field take made a slice a step. A save's `chaseNext.ready`
 * is no further past its `tick`.
 */
export const MOST_PLAN_STEPS = 600;

/** The most characters a saved repath goes round (G-208): those within a few metres of a stuck walker. */
export const MOST_AVOIDED = 256;

/** What a repath round the obstacles is made of (G-208): a loaded game makes the same one again. */
export interface WalkPlanSnapshot {
  readonly from: Vec3;
  readonly goal: Vec3;
  readonly avoid: readonly Vec3[];
}

/** An NPC's gun between two shots (G-185): a loaded game fires when the saved one would. */
export interface GunSnapshot {
  /** Rounds left in the magazine. */
  readonly loaded: number;
  /** Seconds left of a reload, of the draw, and the spread of recent shots in radians. */
  readonly reloading: number;
  readonly drawing: number;
  readonly bloom: number;
}

/** A sniper (ADR-0024, G-185): idle, aiming, resting or on the way, the seconds left, its perch. */
export interface SniperSnapshot {
  readonly phase: "idle" | "aim" | "rest" | "move";
  readonly timer: number;
  /** Index into its perches. */
  readonly perch: number;
}

/**
 * A gunner's fight between two steps (ADR-0089 stage 3): the shots left of its burst, the side it
 * goes round the player, the metres left of its sidestep (0 standing) and the seconds it stands.
 */
export interface TacticSnapshot {
  readonly shots: number;
  readonly side: 1 | -1;
  readonly stride: number;
  readonly rest: number;
  /** Its attack token (ADR-0089 stage 4, v46): the tick it took it and the last it fired on it. Absent without one. */
  readonly token?: { readonly since: number; readonly last: number };
  /** Its fight from a cover point (ADR-0089 stage 7a, v68). Absent out of cover. */
  readonly cover?: CoverTacticSnapshot;
}

/** A gunner's fight from cover (ADR-0089 stage 7a): the point's content id (none while it waits), the phase, its seconds and the crouch. */
export interface CoverTacticSnapshot {
  readonly point?: string;
  readonly phase: "go" | "hide" | "peek" | "wait";
  readonly timer: number;
  readonly crouch: number;
}

/** The longest stride of a gunner round the player, metres: a sidestep is 1.5-3 m (ADR-0089 stage 3), a stride to spread out up to 6 (stage 4). */
export const MOST_STRIDE = 6;

/** A body (ADR-0065): what the street knows of it and where the player put it. */
export interface BodySnapshot {
  /** Where the player stood when she took it down. */
  readonly playerAt: Vec3;
  /** It was fighting her: its body sends the security looking, no report. */
  readonly fought: boolean;
  /** Somebody noticed it already; the security was told. */
  readonly found: boolean;
  readonly reported: boolean;
  /** Dead, not knocked out: nobody wakes it. */
  readonly dead: boolean;
  /** On the player's shoulder. */
  readonly carried: boolean;
  /** In a hiding place: out of everybody's sight. */
  readonly hidden: boolean;
  /** How it died (ADR-0119, v56), only on the dead. */
  readonly death?: CorpseDeath;
}

/** An automatic door's leaf (ADR-0038): how far open (0..1) and seconds its sensor has been empty. */
export interface DoorSnapshot {
  /** `<door>#<leaf>`. */
  readonly key: string;
  readonly open: number;
  readonly idle: number;
}

/** World streaming state: which chunks are resident. Their content is rebuilt from the content tables. */
export interface StreamingSnapshot {
  /** Loaded chunk ids, in content-table order. Unknown ids are ignored on load. */
  readonly loadedChunks: readonly string[];
}

/**
 * A contract as its targets were made (G-178): with the count of jobs done at the time. That
 * count toughened them until ADR-0059 (stage 5); now their level by the district's band does, and
 * the count stays in the save, read by nothing that makes them.
 */
export interface ContractOnSite {
  readonly contract: Contract;
  readonly completed: number;
}

/** One of the heat's reinforcements (G-179): sent in at run time, so made again from this. */
export interface ReinforcementSnapshot {
  /** Which of the heat's it is, from 1: what spreads the searchers and picks the enforcers. */
  readonly n: number;
  /** The tick it came in at (G-202): with `n`, what tells it from one of another heat. */
  readonly since: number;
  readonly type: EnemyTypeId;
  /** The entry it came in by. */
  readonly home: Vec3;
  /** Its state, keyed `security:<n>`. */
  readonly state: EntitySnapshot;
}

/**
 * The heat's reinforcements (G-179): those in the world, how many came in since the heat came up
 * (the next is one more) and the seconds until the next may come.
 */
export interface ReinforcementsSnapshot {
  readonly sent: number;
  readonly wait: number;
  readonly people: readonly ReinforcementSnapshot[];
}

/**
 * The body of a micro-event's mugger (G-233), left lying (or carried, hidden) once the mugging was
 * won: unkeyed and in no content table, so made again from this, as a reinforcement is.
 */
export interface StrayBodySnapshot {
  readonly type: EnemyTypeId;
  /** Whether it is an enforcer (ADR-0033): its key and id decided it, both gone. */
  readonly enforcer: boolean;
  /** Where it goes back to when it wakes. */
  readonly home: Vec3;
  /** The chunk it goes to sleep with. */
  readonly chunk: string;
  /** Its state, keyed `stray:<index>`, with its body (`downed`). */
  readonly state: EntitySnapshot;
}

/**
 * The last shot that hurt or nearly hit the player, or was fired close by (G-901), at its tick (of
 * the save's own count, as `tick`). `source` is the shooter's key (a reinforcement's
 * `security:<n>@<since>`), absent for one with none: loaded, nobody is behind it, as behind one gone.
 */
export interface ThreatSnapshot {
  readonly tick: number;
  readonly source?: string;
}

/** A rotation as a unit quaternion. */
export interface QuatSnapshot {
  readonly w: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * An overturned car's turn back onto its wheels under way (G-1158, v57): from its attitude and the
 * height of its centre when it began (`from`, `y0`) to upright on the ground's plane where its box
 * fits (`to`, at height `ground`, normal `n`, `shift` level from where its centre began), what of its
 * box lay under that plane then (`sunk`, m), `t` seconds in.
 */
export interface CarRightingSnapshot {
  readonly from: QuatSnapshot;
  readonly to: QuatSnapshot;
  readonly y0: number;
  readonly sunk: number;
  readonly ground: number;
  readonly n: Vec3;
  readonly shift: Vec3;
  readonly t: number;
}

/** A wheel of a saved car: its spin (rad/s), its spring's compression (m) and its tyre's slip angle (rad, lagging). */
export interface CarWheelSnapshot {
  readonly omega: number;
  readonly compression: number;
  readonly alpha: number;
}

/**
 * One of the player's cars (ADR-0097, v52): its look and its body's state as the simulation steps
 * it (the centre of mass, the attitude as a quaternion, the velocities, the wheels, the engine and
 * the box, the controls), what the step recomputes (the contacts, the loads, the forces) left out.
 */
export interface CarSnapshot {
  readonly model: VehicleModel;
  readonly tint: number;
  readonly pos: Vec3;
  readonly q: QuatSnapshot;
  readonly vel: Vec3;
  readonly ang: Vec3;
  readonly wheels: readonly CarWheelSnapshot[];
  readonly rpm: number;
  readonly gear: number;
  readonly shift: number;
  readonly controls: DriveInput;
  readonly asleep: boolean;
  readonly still: number;
  /** Where a braked, all but stopped car is held. Absent when free. */
  readonly hold?: Vec3;
  /** The car she drives; at most one. Absent for those she left. */
  readonly driving?: true;
  /** Getting in or out of it, and the clip's time (s). Absent at the wheel or with none. */
  readonly act?: { readonly kind: "enter" | "exit"; readonly t: number };
  /** Its damage, 0 whole .. 1 a wreck (ADR-0097 §5, v53). Absent: whole. */
  readonly damage?: number;
  /** A body in its trunk (ADR-0119 E4, v66): taken for good. Absent: empty. */
  readonly trunk?: true;
  /**
   * A car on repulsors (ADR-0116 §2, v55: Tessen's patrol car, with no wheels, the engine at 0 and in
   * neutral): each pod's compression (m, null with no ground within reach) and the air brake's
   * deployment 0..1. Absent on wheels; a car on repulsors loaded without them hovers from its first step.
   */
  readonly repulsors?: readonly (number | null)[];
  readonly airBrake?: number;
  /** Seconds its locator still reports it to Tessen after she took it (ADR-0116 §6, v55). Absent: off. */
  readonly locator?: number;
  /** Seconds it has lain overturned and all but still (G-1158, v57). Absent: not lying. */
  readonly overturned?: number;
  /** Its turn back onto its wheels under way (G-1158, v57). Absent: none. */
  readonly righting?: CarRightingSnapshot;
  /** Its turns back onto its wheels since it last stood on them a while, and the seconds it has stood since the last (G-1158, v57). Absent: none. */
  readonly rightings?: { readonly n: number; readonly stood: number };
}

/**
 * A saved unit's beat lies below this (ADR-0116 §4: two a district, six beats on today's map): a save
 * names no beat past it. A beat the map does not know is dropped on loading (`police-save.ts`).
 */
export const MOST_POLICE_BEATS = 64;

/** The stages of a unit of Tessen's on a call, in their order (ADR-0116 §4). */
export type PoliceStageName = "respond" | "arrive" | "dismount" | "engage" | "remount" | "return";

/** A call to Tessen (ADR-0116 §4, v59): where, what for (the place of a crime foiled to secure) and for how long (s). */
export interface PoliceCallSnapshot {
  readonly at: Vec3;
  readonly kind: "secure";
  readonly seconds: number;
}

/**
 * A patrol car of Tessen's on a call (ADR-0116 §4, v59): its beat, the call, its stage, its way (the
 * line and the speeds along it, as found: a load does not look for it again) and how far along it it
 * is (m), the counters of its stage and its driving, its driver's controls, its body as a car's
 * (absent while it drives on with none, out of her range) and the keys of its crew out of it
 * (`security:<n>@<since>`, G-202; absent with none out).
 */
export interface PoliceUnitSnapshot {
  readonly unit: number;
  readonly call: PoliceCallSnapshot;
  readonly stage: PoliceStageName;
  readonly path: { readonly points: readonly (readonly [number, number])[]; readonly speeds: readonly number[]; readonly cost: number };
  readonly along: number;
  readonly left: number;
  readonly stuck: number;
  readonly ghost: number;
  readonly unseen: number;
  readonly aside: number;
  readonly blocked: number;
  readonly input: DriveInput;
  readonly car?: CarSnapshot;
  readonly crew?: readonly string[];
  /** Its crew at the car's doors (v60): who (a key of `crew`), by which door (`right` the other seat's) and the clip's kind and time (s of clip). Absent with none. */
  readonly acts?: readonly PoliceCrewActSnapshot[];
  /** Who sits in the car (v70, G-1391): its driver's seat and the other's. Absent with its whole crew in it (no `crew`) or out of it. */
  readonly seats?: readonly CrewSeat[];
  /** How far up its car's doors are, 0 to 1: the driver's and the other's (v70, G-1295). Absent shut, with nobody at them. */
  readonly doors?: readonly [number, number];
}

/** A seat of a patrol car on a call: its man in it, out of it (a key of `crew`, in the seats' order), or gone for good. */
export type CrewSeat = "in" | "out" | "gone";

/** A crew member in the clip of getting out of its car or into it (ADR-0116 stage 5b2, v60). */
export interface PoliceCrewActSnapshot {
  readonly key: string;
  readonly right: boolean;
  readonly kind: "enter" | "exit";
  readonly t: number;
  /** Getting in: the spot where the clip starts, which it still steps onto before it (x, z). Absent once there. */
  readonly walk?: readonly [number, number];
}

/** Tessen's calls and its units on them (ADR-0116 stage 5b, v59). Absent with none of either. */
export interface PoliceSnapshot {
  readonly calls: readonly PoliceCallSnapshot[];
  readonly units: readonly PoliceUnitSnapshot[];
}

export interface SaveSnapshot {
  readonly version: typeof SAVE_SCHEMA_VERSION;
  readonly seed: number;
  /** Internal RNG state, so a loaded game continues the same random stream. */
  readonly rngState: number;
  readonly tick: number;
  /** Live keyed entities plus the ones asleep in unloaded chunks. */
  readonly entities: readonly EntitySnapshot[];
  readonly streaming: StreamingSnapshot;
  /** Leaves of resident doors that are moving or about to close; every other door is shut. */
  readonly doors: readonly DoorSnapshot[];
  readonly domain: DomainState;
  /**
   * A profile asked for in a fight (ADR-0066): it takes effect when the fight is over, after
   * loading too. Absent when none is waiting.
   */
  readonly pendingDifficulty?: DifficultyProfile;
  /**
   * The contract that ended (failed, or paid) while no other was taken since (G-178): its targets
   * are rebuilt from it on loading, so the guards of an alarm fight on. Absent while a contract
   * is in the log, running or cleared (its targets come from there), and before the first is taken.
   * A paid one (no failed flag) has its site cleared (G-195): only its people saved return, and
   * those of them asleep in an older save are left out.
   */
  readonly endedContract?: ContractOnSite;
  /**
   * Jobs replaced by a newer one while some of their people are still in the world (G-178), in
   * the order taken: no chunk brings them back, so only those saved return. Who of them falls
   * asleep with a chunk is gone for good, and the job with him once nobody is left. Absent when none.
   */
  readonly formerContracts?: readonly ContractOnSite[];
  /** The heat's reinforcements (G-179). Absent with none about and none due. */
  readonly reinforcements?: ReinforcementsSnapshot;
  /** Bodies of nobody keyed and none of the heat's (G-233): a won mugging's. Absent with none. */
  readonly strayBodies?: readonly StrayBodySnapshot[];
  /** The last shot at the player (G-901). Absent when none was fired at her yet. */
  readonly lastThreat?: ThreatSnapshot;
  /** The player's cars (ADR-0097, v52), oldest first. Absent with none. */
  readonly cars?: readonly CarSnapshot[];
  /** Tessen's calls and its patrol cars on them (ADR-0116 stage 5b, v59). Absent with none. */
  readonly police?: PoliceSnapshot;
  /** Serialized ink story state (inkjs JSON). */
  readonly narrative: string | null;
  readonly meta: { readonly label: string; readonly objective: string };
}
