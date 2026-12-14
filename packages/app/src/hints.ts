import { type DomainEvents, type EntityId, isWeaponId } from "@seki/core";

/** Keys a hint shows: control actions (resolved through the player's bindings) or fixed codes. */
export interface HintDef {
  readonly id: string;
  readonly keys: readonly string[];
  /** Touch devices get their own words (`hint.<id>.touch`) and no keys; the text is `hint.<id>` (ADR-0056). */
  readonly touch?: boolean;
  /** Seconds on screen at most, even when the player never does it. */
  readonly seconds: number;
}

/** The first-run hints, in the order they usually come up. Keys are actions or `code:` codes. */
export const HINTS = {
  move: { id: "move", keys: ["forward", "left", "back", "right", "code:MouseMove"], touch: true, seconds: 20 },
  sprint: { id: "sprint", keys: ["sprint", "jump", "crouch"], seconds: 10 },
  talk: { id: "talk", keys: ["interact"], touch: true, seconds: 15 },
  fight: { id: "fight", keys: ["fire", "aim", "reload"], touch: true, seconds: 12 },
  loot: { id: "loot", keys: ["interact"], touch: true, seconds: 20 },
  inventory: { id: "inventory", keys: ["code:KeyI", "nextWeapon"], touch: true, seconds: 10 },
  journal: { id: "journal", keys: ["code:KeyJ"], touch: true, seconds: 8 },
  // System hints (gap audit, UI/UX): no keys, what the system does and how to get out of it.
  heat: { id: "heat", keys: [], seconds: 12 },
  disguise: { id: "disguise", keys: [], seconds: 12 },
  // The mission tutorial (gap audit P1 point 8): taught when the moment comes, by doing it.
  stealth: { id: "stealth", keys: ["crouch"], touch: true, seconds: 14 },
  takedown: { id: "takedown", keys: ["interact"], touch: true, seconds: 14 },
  scan: { id: "scan", keys: ["scan"], touch: true, seconds: 12 },
  heal: { id: "heal", keys: ["useItem"], touch: true, seconds: 10 },
  ability: { id: "ability", keys: ["ability"], touch: true, seconds: 10 },
  levelUp: { id: "levelUp", keys: ["code:KeyK"], touch: true, seconds: 12 },
} as const satisfies Record<string, HintDef>;

type HintId = keyof typeof HINTS;

/** What the tracker needs to know about each step of play. */
export interface HintTick {
  /** Seconds since the last tick. */
  readonly dt: number;
  /** The player is in control (no menu, dialogue, shop or bag open). */
  readonly inControl: boolean;
  /** Metres the player moved since the last tick. */
  readonly moved: number;
  readonly sprinting: boolean;
  readonly characterOpen: boolean;
  /** The player is crouched. */
  readonly crouched?: boolean;
  /** Down to half health or less with a medkit in the bag. */
  readonly hurt?: boolean;
  /** The fitted cyberware gives an ability to trigger. */
  readonly hasAbility?: boolean;
  /** A weapon is in the active slot. Absent counts as armed (a tracker fed without it, in tests). */
  readonly armed?: boolean;
}

/** Seconds crouched with an enemy wary that count as having learnt to sneak. */
const CROUCH_LEARNT = 1;

/** The container of a weapon a dead enemy let fall (`weapon:<key>`, ADR-0119 E3). */
const isWeaponDrop = (key: string): boolean => key.startsWith("weapon:");

/**
 * First-run hints (onboarding): each one comes up once, when its moment arrives (a new game,
 * the first talk, the first job, the first bag), stays until the player does it or its time
 * runs out, and is then remembered as seen. One at a time, only while the player is in control.
 *
 * The mission tutorial goes the same way, just in time ("The Gamer's Brain", Hodent 2017: teach
 * a mechanic when the player needs it, by doing it): the first wary enemy teaches crouching,
 * then the takedown from behind, then the scanner; half health with a medkit the medkit; an
 * implant with an ability its key; a new level the points in the Progress tab.
 */
export class HintTracker {
  private readonly queue: HintId[] = [];
  private current: { id: HintId; shown: number } | null = null;
  private moved = 0;
  private sprinted = 0;
  private crouched = 0;
  private shots = 0;

  constructor(
    private readonly seen: Set<string>,
    private readonly onSeen: (seen: readonly string[]) => void,
    private readonly playerId: () => EntityId | null,
  ) {}

  /** The hint to show now, or null. */
  get active(): HintDef | null {
    return this.current ? HINTS[this.current.id] : null;
  }

  /** A new game starts the walk-through. */
  start(): void {
    this.queue.length = 0;
    this.current = null;
    this.moved = 0;
    this.sprinted = 0;
    this.crouched = 0;
    this.shots = 0;
    this.want("move");
  }

  /** Domain events raise and clear hints. */
  onEvent<K extends keyof DomainEvents>(type: K, e: DomainEvents[K]): void {
    const player = this.playerId();
    switch (type) {
      case "InteractionFocusChanged":
        if ((e as DomainEvents["InteractionFocusChanged"]).prompt) this.want("talk");
        return;
      case "InteractionStarted":
        this.done("talk");
        return;
      case "ContractAccepted":
        this.want("fight");
        return;
      // The first weapon (Kaito's pistol) is the moment to learn to shoot it.
      case "ItemAdded":
        if (isWeaponId((e as DomainEvents["ItemAdded"]).defId)) this.want("fight");
        return;
      case "ShotFired":
        if ((e as DomainEvents["ShotFired"]).shooterId === player && ++this.shots >= 2) this.done("fight");
        return;
      // A fallen weapon is picked up, not searched (ADR-0119 E3): it neither raises nor clears the search.
      case "LootDropped":
        if (!isWeaponDrop((e as DomainEvents["LootDropped"]).containerKey)) this.want("loot");
        return;
      case "LootTaken":
        if (!isWeaponDrop((e as DomainEvents["LootTaken"]).containerKey)) this.done("loot");
        this.want("inventory");
        return;
      case "WeaponSwitched":
        if ((e as DomainEvents["WeaponSwitched"]).entityId === player) this.done("inventory");
        return;
      case "QuestAdvanced":
        this.want("journal");
        return;
      case "HeatChanged": {
        const heat = e as DomainEvents["HeatChanged"];
        if (heat.previous === 0 && heat.level > 0) this.want("heat");
        // Lying low until the search ended is the lesson learnt.
        else if (heat.level === 0) this.done("heat");
        return;
      }
      case "DisguiseChanged":
        if ((e as DomainEvents["DisguiseChanged"]).role !== null) this.want("disguise");
        return;
      case "AwarenessChanged": {
        const state = (e as DomainEvents["AwarenessChanged"]).state;
        // A wary enemy, not yet one that has seen the player: the moment to sneak.
        if (state === "suspicious" || state === "searching") this.want("stealth");
        return;
      }
      case "TakedownStarted":
        this.done("takedown");
        return;
      case "ScanFocusChanged":
        if ((e as DomainEvents["ScanFocusChanged"]).targetId !== null) this.done("scan");
        return;
      case "ItemUsed":
        if ((e as DomainEvents["ItemUsed"]).itemId === "medkit") this.done("heal");
        return;
      case "AbilityActivated":
        this.done("ability");
        return;
      case "LevelUp":
        this.want("levelUp");
        return;
      default:
    }
  }

  /** Moves the current hint on; returns true when what is shown changed. */
  tick(t: HintTick): boolean {
    const before = this.current?.id ?? null;
    this.moved += t.moved;
    if (t.sprinting) this.sprinted += t.dt;
    if (this.moved >= 3) this.done("move");
    if (this.sprinted >= 0.8) this.done("sprint");
    if (t.characterOpen) this.done("inventory");
    // Only a level's points waiting: opening the screen before the first level teaches nothing about them.
    if (t.characterOpen && this.wants("levelUp")) this.done("levelUp");
    if (t.crouched && this.wants("stealth")) this.crouched += t.dt;
    if (this.crouched >= CROUCH_LEARNT) this.done("stealth");
    if (t.hurt) this.want("heal");
    if (t.hasAbility) this.want("ability");
    if (this.current && t.inControl) {
      this.current.shown += t.dt;
      if (this.current.shown >= HINTS[this.current.id].seconds) this.done(this.current.id);
    }
    if (!this.current && t.inControl) {
      // Shooting is taught only with a weapon in hand to shoot (the prologue has none, decision of 5.12).
      const i = this.queue.findIndex((id) => id !== "fight" || t.armed !== false);
      const next = i < 0 ? undefined : this.queue.splice(i, 1)[0];
      if (next) this.current = { id: next, shown: 0 };
    }
    return (this.current?.id ?? null) !== before;
  }

  /** The hint is waiting or on screen. */
  private wants(id: HintId): boolean {
    return this.current?.id === id || this.queue.includes(id);
  }

  private want(id: HintId): void {
    if (this.seen.has(id) || this.queue.includes(id) || this.current?.id === id) return;
    this.queue.push(id);
  }

  private done(id: HintId): void {
    const i = this.queue.indexOf(id);
    if (i >= 0) this.queue.splice(i, 1);
    if (!this.seen.has(id)) {
      this.seen.add(id);
      this.onSeen([...this.seen]);
    }
    if (this.current?.id === id) this.current = null;
    // Walking done: the next lesson is running and jumping.
    if (id === "move") this.want("sprint");
    // Sneaking done: the takedown from behind, then the scanner that shows who is who.
    if (id === "stealth") this.want("takedown");
    if (id === "takedown") this.want("scan");
  }
}
