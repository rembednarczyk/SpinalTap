# H3: projekt dealDamage (22.12, przebieg wyr5vh3tw, tylko odczyt)

## Moduł i sygnatura
New file /home/user/SpinalTap/packages/sim/src/world/deal-damage.ts, about 45 lines, far under the ADR-0031 limits (eslint.config.js:34-35: 500 lines, 120 per function).

Why world/ and not systems/: the callers are in both (world/deflect.ts, world/vehicle/strike.ts, and six files in systems/). It needs values only from @seki/core (applyDamage) and ./street (isEngaged, noteViolence), plus types from ./components and ./context. street.ts takes values only from core, and its local imports are types (street.ts:1-17). So no import cycle arises; dependency-cruiser.config.cjs:12 makes cycles an error.

It must not import combat-system.ts, because combat-system imports deflect.ts (combat-system.ts:40) and deflect.ts will import this file. That is one reason defenderOf, landedDamage and wearPlayerClothes stay with the shot and melee callers. No export from world/index.ts is needed; tests can import the src path, as strike-helpers.ts:4-7 already does.
```ts
/** One piece of damage, already worked out: the caller has rolled, applied armour, difficulty and guard. */
export interface DamageHit {
  /** Whole points that land. The event goes out for 0 too, as today. */
  readonly amount: number;
  readonly critical: boolean;
  /** Whose doing it is: the event's `sourceId` and `lastHitBy` (a car's id with nobody of hers at the wheel, the target itself for a fall). */
  readonly by: EntityId;
  readonly cause: CorpseCause;
  /** What it counts to in her style; null clears it; "keep" leaves the last one (car and blast today). */
  readonly style: StyleKind | null | "keep";
  readonly zone: HitZone;
  readonly at: Vec3;
  /** Is it violence of hers, judged by `isEngaged` before this hit alerts the target? */
  readonly assault: boolean;
  /** Does it provoke an awake AI? */
  readonly alert: boolean;
  /** Only a car's blow has one. */
  readonly dir?: Vec3;
  /** G-1172, G-1964: `lastHitBy` stays as it was. To be deleted with the fix. */
  readonly keepKiller?: boolean;
}

export const dealDamage = (ctx: SimContext, target: Entity, hit: DamageHit): void => {
  if (!target.health) return;
  // Before the alert: once alerted the target counts as fighting, and the blow is no assault (street.ts:57, :89).
  if (hit.assault) noteViolence(ctx, target, isEngaged(target), hit.at);
  target.health = applyDamage(target.health, hit.amount);
  if (!hit.keepKiller) target.lastHitBy = hit.by;
  if (hit.style !== "keep") target.lastHitStyle = hit.style ?? undefined;
  target.lastHitCause = hit.cause;
  if (hit.alert && target.ai && !target.unconscious) target.ai.alerted = true;
  ctx.bus.emit("DamageDealt", { sourceId: hit.by, targetId: target.id, amount: hit.amount, critical: hit.critical, zone: hit.zone, at: hit.at, ...(hit.dir ? { dir: hit.dir } : {}) });
};

`assault`, `alert`, `critical` and `style` are required on purpose, so each call states its own answer and nothing rests on a default. The function takes no RandomPort and draws nothing. It must NOT skip a target at 0 health: a later pellet of one shot still emits today (combat-system.ts:177-179 has no such check).
```
## Kolejność
- 1. Return if the target has no health. All eight joined callers have already checked this, so it only satisfies the type.
- 2. assault: noteViolence(ctx, target, isEngaged(target), at). It must come before the alert, because isEngaged reads ai.alerted (street.ts:57) and noteViolence returns early when engaged (street.ts:89). Moving it after the alert would lose the assault and `wronged`, and so the murder at death-system.ts:172.
- 3. health = applyDamage(target.health, amount).
- 4. lastHitBy = by, unless keepKiller.
- 5. lastHitStyle: set, cleared (null), or left ("keep").
- 6. lastHitCause = cause.
- 7. alert: ai.alerted = true if there is an ai and the target is not unconscious.
- 8. emit DamageDealt, with `dir` only when given. Steps 3-7 emit nothing and draw nothing, so only their place between violence and event can be observed. This is today's order at the shot, melee and deflect.
- BEFORE the call, at the site: rolls and guards, resolveAttack (exactly one draw), landedDamage, the shot's AttackBlocked, the hack's search state, wearPlayerClothes.
- wearPlayerClothes moves from between lastHitCause and the alert (combat-system.ts:239, melee-system.ts:162) to the line just before dealDamage. It only reads and writes ctx.state.domain (combat-system.ts:103-107), noteViolence returns at once for a player target, and no event falls between the two places. It still runs after this hit's resolveAttack and before the next one's defenderOf.
- AFTER the call, at the site: melee AttackBlocked, stagger, knockback and threaten; the takedown's noteViolence; everything done once per shot or swing.
## Miejsca
### packages/sim/src/systems/combat-system.ts:234-249 (hitWithPellet)
```ts
if (target.player) wearPlayerClothes(ctx, outcome.zone);
dealDamage(ctx, target, { amount: outcome.damage, critical: outcome.critical, by: shot.shooter.id, cause: "shot", style: shot.shooter.player ? weaponStyle(weapon.id) : null, zone: outcome.zone, at: point, assault: !!shot.shooter.player, alert: true });
```
Poza funkcją: rollEvades, dash and guard deflection, guardAgainst, resolveAttack with the passed rng, landedDamage, AttackBlocked BEFORE the call (:233), clothes, and the returned `!!target.player`. In fireShot, once per shot: bloom, alertNearbyGangers, disturb, offend, warnPlayer. The `health` argument of hitWithPellet can go: it is the target.health read at :178-179, and nothing between there and :235 writes it.
### packages/sim/src/systems/melee-system.ts:157-164 (land)
```ts
if (t.player) wearPlayerClothes(ctx, outcome.zone);
dealDamage(ctx, t, { amount: outcome.damage, critical: outcome.critical, by: f.id, cause: "melee", style: f.player ? "melee" : null, zone: outcome.zone, at: chest, assault: !!f.player, alert: true });
```
Poza funkcją: The reach and evasion filter, the parry branch, strikeZone, resolveAttack with ctx.rng, landedDamage, clothes. AFTER the call: AttackBlocked or stagger and knockback (:165-177), threaten (:178). After the loop: strikeParked, MeleeStrike, alertNearbyGangers, disturb.
### packages/sim/src/world/deflect.ts:55-62 (deflectShot)
```ts
// The shooter's gun, not one of hers: the fight is not counted (ADR-0059 stage 6), so no style.
dealDamage(ctx, target, { amount: outcome.damage, critical: false, by: defender.id, cause: "shot", style: null, zone: outcome.zone, at: result.point, assault: true, alert: true });
```
Poza funkcją: Stamina cost, hitscan, ProjectileReflected, the return on no health or zone, resolveAttack with critChance 0 (it still takes its one draw).
### packages/sim/src/systems/scanner-system.ts:280-293 (shortCircuit)
```ts
dealDamage(ctx, target, { amount: damage, critical: false, by: player.id, cause: "hack", style: "quickhack", zone: "torso", at, assault: true, alert: false });
```
Poza funkcją: The device branch, the perk scale, and disturb after. The search block (:287-292) moves to just BEFORE the call, so the state is still complete when the event goes out. That is safe: it writes lastKnown and search, which isEngaged does not read (street.ts:57), and with alert false `ai.alerted` is the same on either side.
### packages/sim/src/systems/takedown-system.ts:181-186 (kill)
```ts
dealDamage(ctx, target, { amount: target.health.current, critical: false, by: player.id, cause: "takedown", style: "stealth", zone: "torso", at: chestOf(target), assault: false, alert: false });
```
Poza funkcją: addComponent downed BEFORE the call (:180). noteViolence AFTER it in advance (:221), with `engaged` captured at :215 and the body's id, shared with the knock-out. applyDamage of all the health gives the same {current: 0, max}. chestOf does not read health (hitscan.ts:150-153), so computing it before the health write changes nothing.
### packages/sim/src/systems/movement-system.ts:347-352 (land)
```ts
// Nobody pushed: the faller is its own source, so a fatal fall is not held against the player (death system).
dealDamage(ctx, e, { amount: damage, critical: false, by: e.id, cause: "fall", style: null, zone: "leg", at, assault: false, alert: false });
```
Poza funkcją: The drop and the landing slowdown, the `damage > 0` condition (:346), Landed after the event (:354), hearNoise.
### packages/sim/src/systems/sabotage-loud.ts:158-162 (blast)
```ts
dealDamage(ctx, e, { amount, critical: false, by: by?.id ?? e.id, cause: "blast", style: "keep", zone: "torso", at: { ...chest }, assault: false, alert: true, keepKiller: !by || !!e.player });
```
Poza funkcją: The loop and its filter (:155-157), disturb after the loop (:164). No difficulty, clothes or threaten, even when she is the one hurt: as today.
### packages/sim/src/world/vehicle/strike.ts:200-203 (kill)
```ts
dealDamage(ctx, b, { amount: b.health.current, critical: true, by, cause: "struck", style: "keep", zone: "torso", at: { ...b.position }, dir, assault: false, alert: false, keepKiller: !driver });
```
Poza funkcją: The dead or no-health guard (:198), and the callers' run.dealt and runDriver (strike-run.ts:97-99, run-over.ts:212-219). `by` equals driver.id whenever a driver is given (strike.ts:228 and :238 with runDriver :245-249; run-over.ts:208-209), so writing `by` is today's write.
## Zostawić
- packages/sim/src/world/vehicle/strike.ts:176-194 (blow). It writes lastHitBy and the alert even for a body with NO health (:178-184), and the cause even when it deals 0 and sends no event (:185-192). Joining needs a `silent` option plus a second copy of the attribution and alert for the no-health case. That costs more than the four lines it saves.
- packages/sim/src/systems/carry-system.ts:78-86 (stowBody). It sends no DamageDealt, raises no violence and no alert, and takes the killer only when there is a player. It would be the only user of a no-event option; with an event, a damage number and a hit sound would appear.
- packages/sim/src/systems/takedown-system.ts:145-173 (knockOut). It touches no health and no lastHit*, and it calms the ai instead of alerting it.
- AttackBlocked: before DamageDealt for a shot (combat-system.ts:233, :242), after it for melee (melee-system.ts:164-165). No test pins this today, so it stays at the sites.
- threaten: per target in melee (melee-system.ts:178), once per trigger pull and also for near misses in a shot (combat-system.ts:196, :254-262), never for a fall or a blast.
- alertNearbyGangers and disturb: they must stay after all pellets or targets, else later targets count as engaged and their assaults vanish.
- resolveAttack, landedDamage, defenderOf: used by three, two and three of the ten sites; keeping the draw at the site keeps the random sequence visibly unchanged.
- Health changes that are not hits, as the first reader's map lists them (not re-read by me): withPlayerMaxHp, regradeEnemies, applyEntitySnapshot, Second Heart, regeneration.
## Commity
- 1. test(sim): tabela skutków każdego trafienia (H3). Only the new packages/sim/test/deal-damage-sites.test.ts, green on today's code. No production change.
- 2. refactor(sim): dealDamage, odbity pocisk i zwarcie (H3). Adds world/deal-damage.ts and moves deflect.ts and scanner-system.ts. The table must stay green without edits.
- 3. refactor(sim): strzał i cios przez dealDamage (H3). Moves combat-system.ts and melee-system.ts, the two sites the golden hash runs through. Kept alone so that a moved hash points at one commit. determinism.test.ts must not change.
- 4. refactor(sim): obalenie i upadek przez dealDamage (H3). Moves takedown-system.ts kill and movement-system.ts land.
- 5. refactor(sim): wybuch i śmierć pod autem przez dealDamage (H3). Moves sabotage-loud.ts blast and strike.ts kill, both with keepKiller, so today's bugs stay visible at the call. End of the no-behaviour-change PR; commits 1-5 need no changelog entry.
- 6. SEPARATE PR, fix(sim): cudze auto i ładunek bez sprawcy nie są jej zabójstwem (G-1172, G-1964). Delete `keepKiller` from the blast and kill calls and from DamageHit, so lastHitBy is always `by`. In blow (strike.ts:181), write `b.lastHitBy = by` outside `if (driver)`. kill then no longer needs its `driver` parameter, and runDriver, whose only caller is strike-run.ts:99, can go. Flip the table's foreign-car row. Add a changelog.d entry and close both glitches. Write the car's or the target's own id, never undefined: death-system.ts:177 treats undefined as the player's kill for reputation.
- NOT in commit 6, a question for the user: `style: "keep"`. Someone she shot and then ran over herself still counts as a fight of that gun (death-system.ts:179). With another killer the style is not read at all, so neither glitch needs it changed.
## Ryzyka
- The golden hash cannot guard this alone. By the readers' maps it hashes the snapshot and not events, and its script has no deflect, car, blast, damaging hack or takedown. Commits 2, 4 and 5 rest on the table from commit 1.
- The alert is the easiest thing to break unseen, since the noise of the shot or swing alerts the target in the same step. Only the copy taken at the event catches it.
- A `current <= 0` guard added to dealDamage 'for safety' would drop DamageDealt events that later pellets send today.
- Calling dealDamage once per shot instead of per pellet would change the offences: the first pellet alerts an AI target and later ones see it engaged, while a target without ai gets one assault per pellet.
- In the takedown, `assault: true` would look natural and be wrong: the crime would lose the body's id (takedown-system.ts:221) and be pushed before the event.
- The fix in commit 6 changes more than murder and XP. Someone never hit before and killed by a foreign car has lastHitBy undefined today, which death-system.ts:177 holds against her in reputation; with the car's id it no longer is. That matches the comment at :176, but it belongs in the changelog. EntityKilled would also carry the car's id as killerId; its only reader found is haptics.ts:47, which compares it with the player.
- G-1172 may not be reachable in play now: detonate always passes the player entity, and with no player byPlayer is false anyway (death-system.ts:165). The fix is still right, but its test has to be at function level.
- After commit 5, three files write lastHit*: deal-damage.ts, strike.ts (blow) and carry-system.ts (stowBody). The gain is eight sites on one path, not a single writer.
- Row 14 needs a rolling car with session.driving = null. The nearest pattern found (vehicle-run-over.test.ts:23) uses it for a car at rest, so check first that such a car keeps rolling into the walker; otherwise use a police or traffic scene.
- Checked at 22a34287. The local origin/main (ca435203) is one commit ahead, and packages/sim and packages/core are identical in both, so the line numbers hold. G-1964 is not in docs/glitches.md here, only in the rejestr-1374 worktree (docs/glitches.md:6108). Nothing was run: 'unchanged' comes from reading, not from a test.
## Pierwszy test
File: /home/user/SpinalTap/packages/sim/test/deal-damage-sites.test.ts. One it.each table, one row per case, written against today's code through the real paths (sim.step and commands), not through the new function.

START of every row: the target carries another hit's marks: lastHitBy = 9999, lastHitStyle = "pistol", lastHitCause = "unknown". This is what shows which fields a site sets, clears or leaves.

RECORDED, in one ordered list per row:
- pushes to session.street.offences, wrapped as `crimes` does in strike-helpers.ts:77-86, as "offence:assault" and so on;
- the events AttackBlocked, ProjectileReflected, DamageDealt (whole payload, with whether the `dir` key is present), Staggered, Landed, BodyHidden, TakedownDone, EntityKilled.
At each DamageDealt and EntityKilled, a copy of the target's health, lastHitBy, lastHitStyle, lastHitCause, ai.alerted, ai.search and wronged. Reading at the event matters: after the step, alertNearbyGangers (combat-system.ts:182, melee-system.ts:183) has alerted the target anyway and would hide a missing alert.

ROWS:
1. she shoots an unalerted ganger: assault, then the event; style of the gun, alerted.
2. the same, already alerted: no assault.
3. an NPC shoots her behind a raised guard without the implant: AttackBlocked before DamageDealt, style cleared, the garment worn already at the event.
4. she hits an unalerted ganger with the baton: style melee, Staggered after the event.
5. an NPC hits her guard: DamageDealt before AttackBlocked, garment worn.
6. a returned bullet. Set the shooter's ai.alerted to false in a ProjectileReflected listener (deflect.ts:52 emits it before the violence), so the assault and the alert show; style cleared, killer hers.
7. Short Circuit: assault, not alerted, search > 0 at the event, style quickhack.
8. lethal takedown: DamageDealt, then the assault, then TakedownDone, then EntityKilled; cause takedown.
9. an NPC falls: killer itself, style cleared, zone leg, Landed after.
10. the W-3 charge on a ganger: killer hers, style STILL "pistol", alerted, no offence.
11. the same charge on her: sourceId hers, lastHitBy still 9999.
12. her car, a survivor: hitAndRun, killer hers, style still "pistol", dir present, critical false.
13. her car, a fatal strike: a second DamageDealt with critical true and dir, then EntityKilled in the same step.
14. a car with nobody of hers at the wheel, on someone whose lastHitBy is the PLAYER: sourceId is the car, lastHitBy still the player. Its name says G-1964; commit 6 flips this row.
15. a wheel over a body at 1 health: no DamageDealt from `blow`.
16. stowing a knocked-out body: no DamageDealt at all; at EntityKilled cause stowed, killer hers, no style.

SCENES to reuse: corpse-scenes.ts (plac, withSmg, withBaton, gangerAt), corpse-every-death.test.ts (hack aim, the fall from 16 m, the lit fuse on S2), strike-helpers.ts, takedown-scenes.ts, the duel in wave2-dash-deflect.test.ts:114-131, the freezer in body-stowage.test.ts.

NOT covered by a row: a blast with no culprit. blast is private and its only caller passes the player entity (sabotage-loud.ts:169-174), so the G-1172 case needs a direct dealDamage test in commit 6.
## Uwagi dwóch recenzentów (wygrywają z projektem)
- [fix] Commit 6 (the separate fix PR) breaks a case that is right today. Someone thrown by a foreign car who is still sliding when HER wheel kills them stops being her kill: no murder, XP or reputation. The mirror case stays wrong, so G-1964 is only half closed.
  Dowód: packages/sim/src/world/vehicle/run-over.ts:46 (isLying) counts a struck body as lying from landT, so also while it slides. run-over.ts:210 calls blow with her as driver, which sets lastHitBy to hers (strike.ts:181). run-over.ts:215-216 then returns with 'Still sliding, it dies where it stops', without updating run.by or run.driver. Later strike-run.ts:99 calls kill with run.by, which is the FOREIGN car. Today runDriver returns undefined, so strike.ts:200 leaves lastHitBy as hers and death-system.ts:165-187 counts the kill as hers. With 'lastHitBy is always by', kill overwrites it with the car's id. Mirror case: she strikes, a foreign car's wheel kills during the slide, and kill still writes run.by = her. Fix in commit 6: either the wheel's fatal blow hands its by/driver to the run, or kill at rest does not write lastHitBy and leaves the last blow's. Add a table row for each direction. Commits 1-5 are not affected: keepKiller: !driver reproduces today's write in both cases.
- [fix] Commit 6 says to flip only the table's foreign-car row, but row 11 (her own charge on her: 'lastHitBy still 9999') must flip too, or the test goes red.
  Dowód: Row 11 relies on sabotage-loud.ts:159, `if (by && !e.player) e.lastHitBy = by.id`, which the plan carries as keepKiller: !by || !!e.player. Commit 6 deletes keepKiller from blast, so lastHitBy becomes her own id. Nothing in play reads it: the death system's player branch (death-system.ts:155-162) ends before lastHitBy is used. So either flip row 11 in commit 6, or keep the player exception and say so.
- [minor] The risks list for commit 6 omits readers of lastHitBy outside the death system. The fix also stops a foreign car's kill from provoking a gang and adding its grudge.
  Dowód: packages/sim/src/systems/territory-system.ts:89 returns unless m.lastHitBy === player.id (or it is a takedown), then runs setStandings(grudgeAfter ... 'kill') and provoke. packages/sim/src/systems/ai/ganger-restraint.ts:56 raises struckFlag when e.lastHitBy === player.id. Both run before deathSystem (systems/index.ts, createTerritorySystem and restraintSystem precede it). The restraint flag was already raised in the step she hit, so in practice only the territory changes. The new result is the wanted one, but it belongs in the test and the changelog entry.
- [minor] Row 15 ('a wheel over a body at 1 health: no DamageDealt from blow') is misleading as an assertion, because one DamageDealt does go out in that case.
  Dowód: In strike.ts:186-189, harm is at least 1, so harm >= current is true at 1 health and blow returns fatal with amount 0 and no event. run-over.ts:219 then calls kill at once for a body with no run, and kill emits DamageDealt with amount 1 and critical true (strike.ts:203). The row should expect exactly one event, amount 1 and critical, then EntityKilled.
- [minor] The reason given for 'no import cycle' is wrong, though the conclusion holds: type-only imports do count in the cycle check.
  Dowód: dependency-cruiser.config.cjs sets tsPreCompilationDeps: true, so `import type` edges take part in no-circular (:12). It is still acyclic. deal-damage.ts would import only core, street, components and context. The site files already import context and components themselves (e.g. movement-system.ts:3,8; scanner-system.ts:34-35; strike.ts:4-5), so if any of those led back to a site file, today's code would already have a cycle.
- [minor] No behaviour change found in commits 1-5. This is a confirmation, not a defect.
  Dowód: Read each site. Shot: combat-system.ts:234-249; the health passed in is the one read at :178-179 and nothing writes it before :235. Melee: melee-system.ts:157-164. Deflect: deflect.ts:54-62; only the order of lastHitCause and lastHitStyle differs, with no event between. Hack: scanner-system.ts:279-293; isEngaged and noteViolence (street.ts:57, :88-94) do not read lastKnown or search. Takedown: takedown-system.ts:179-187, with noteViolence after it at :221; applyDamage (combat-rules.ts:63-66) returns the same max with current 0. Fall: movement-system.ts:346-353. Blast: sabotage-loud.ts:158-162. Car kill: strike.ts:197-204; `by` equals driver.id whenever a driver is given (strike.ts:227-228, 238, 245-249; run-over.ts:208-209). Clothes: wearPlayerClothes touches only state.domain (combat-system.ts:103-107), and noteViolence returns at once for a player target (street.ts:90). No draw moves, because resolveAttack stays at the site. Clearing style by assigning undefined matches today; only stowBody uses delete (carry-system.ts:86) and it is left alone. The lastHit* fields are marked never saved (entity.ts:108-119). This rests on reading only; nothing was run.
- [fix] Commit 6 as specified adds a wrong attribution and leaves one path of G-1964 open. A throw's death is dealt later with `run.by`, the FIRST striker, but a wheel of another car can make that throw fatal while the body is still sliding. (a) A foreign or driverless car throws someone, and her wheel then kills him in the slide. Today `blow` writes lastHitBy = her and the late kill leaves it, so it counts as her kill. With 'kill always writes `by`, no driver parameter', the late kill overwrites it with the first car's id, and her murder, XP and reputation vanish. (b) The mirror case: her throw, made fatal by a foreign wheel, still ends as her kill, before and after commit 6. Fix: make run.by (and driver) mutable and set it in wheelOver when that wheel's blow makes the run fatal. Add both cases as tests.
  Dowód: packages/sim/src/world/vehicle/run-over.ts:206-217: wheelOver calls blow with the wheel's own `by` and driver, sets run.fatal = true and returns while run.t < run.plan.rest.t, without touching run.by. run-over.ts:52-55: isLying is true from landT, so a sliding body is hit by wheels. strike-run.ts:97-99: kill(ctx, e, run.by, runDriver(ctx, run.driver), ...). thrown-types.ts:35-38: `by` and `driver` are readonly. strike.ts:181 and :200: today both write lastHitBy only when there is a driver.
- [fix] No row covers an unconscious target, so the first test would not catch dealDamage losing `!target.unconscious` from its alert step. That condition holds at all four alert sites the plan joins. A body shot, hit or blasted while knocked out would become alerted, and the job's alarm and crew checks read `ai.alerted` with no unconscious check. Add a row: she shoots a knocked-out ganger with enough health, and ai.alerted stays false at the event.
  Dowód: Guard today: combat-system.ts:241, melee-system.ts:163, deflect.ts:61, sabotage-loud.ts:161. Readers without the check: contract-plan-system.ts:22, sabotage-system.ts:44. The plan's rows 1-16 have an unconscious body only in row 16 (stowing), which does not go through dealDamage; row 15 checks `blow`, which stays outside too. A grep of packages/sim/test for 'unconscious' and 'alerted' showed no test that shoots a knocked-out ganger and checks his alert.
- [fix] The plan names the 'current <= 0 guard' and 'once per shot instead of per pellet' as risks, but no row would catch either. All her shot rows can be built with the SMG, which fires one pellet. Add a shotgun row at close range on a target with 1 health: several DamageDealt in one step, the later ones on a target already at 0. Count the offences for a target without ai as well.
  Dowód: combat-system.ts:164 loops over weapon.pellets and :178-179 check only that health exists. hitscan.ts:86-95 does not skip bodies at 0 health, and the death system removes them only later in the step (systems/index.ts, deathSystem after combatSystem). Only one weapon has 9 pellets (packages/core/src/items/catalog.ts:558). The suggested scene withSmg uses hebi_smg (test/corpse-scenes.ts:22-26). My grep for 'shotgun|pellet' in sim/test (first 20 lines) showed loot, range and balance tests, none about several hits per shot.
- [fix] Row 13 (her fatal car strike) cannot see whether strike.ts `kill` still takes the killer. The start marks (lastHitBy 9999, cause 'unknown') are already overwritten by `blow` at the impact, seconds earlier, and `blow` does not move in this refactor. A wrong `keepKiller: true` at the moved call would stay green. The write matters today: if a ganger shoots the thrown body in flight, the late kill takes the killer back to her. Put the marks on again after VehicleRanOver, before the rest, and expect hers and 'struck' at the second DamageDealt.
  Dowód: strike.ts:181 and :185: blow writes lastHitBy and lastHitCause first. strike.ts:200-201: kill writes them again. strike-run.ts:97-99: the kill comes only at run.plan.rest.t.
- [fix] Row 14 (a car with nobody of hers at the wheel) does not say the strike must be fatal. If the walker survives, only `blow` runs, which the plan leaves alone, so `keepKiller: !driver` at the moved kill call has no coverage. The row must force a death (low health is enough) and assert lastHitBy at the critical DamageDealt and at EntityKilled.
  Dowód: strike.ts:188: fatal when harm >= b.health.current. Siting: `kill` is called only for a fatal run (strike-run.ts:97) or a fatal wheel (run-over.ts:211-219). The plan's row 14 text: 'sourceId is the car, lastHitBy still the player', with no death required.
- [minor] The list of what commit 6 changes is incomplete. Two more systems read lastHitBy: a gang's territory grudge and provocation, and Hebi's 'she struck one of ours' flag. After the fix a gang member she had wounded and a foreign car killed no longer raises the 'kill' grudge or provokes the gang. That is probably wanted, but it is gameplay and belongs in the changelog and in a test.
  Dowód: territory-system.ts:89 (m.lastHitBy !== player.id) with :90-92 (setStandings, provoke). systems/ai/ganger-restraint.ts:56 (e.lastHitBy === player.id, then raiseFlag). The plan's risks name only murder, XP, reputation and killerId.
- [minor] The `assault` field's comment says something false. It asks 'Is it violence of hers', yet the lethal takedown is violence of hers, raises an assault, and must pass false. The next author will read false as 'not a crime' or 'correct' it to true, which reports the crime twice and without the body's id. Name it for what it does (for example `noteAssault`: 'dealDamage reports it; false when the caller reports it itself, with a body id'), or pass an optional body id.
  Dowód: Plan signature and its takedown row (assault: false). takedown-system.ts:215-221: noteViolence with target.id after the kill. The plan's own risk: '`assault: true` would look natural and be wrong'.
- [minor] The table records only the crime's name ('offence:assault'), so a wrong `at` or victim passed to noteViolence through the new function, or a lost body id in the takedown, would not show. Record crime, victim, body and at.
  Dowód: Plan's RECORDED section. Offence fields: street.ts:33-50 (at, body, victim). takedown-system.ts:221 passes target.id as body; the shot passes the hit point (combat-system.ts:234), melee the chest (melee-system.ts:157).
- [minor] The design is not worse than today, but the gain is modest: 12 fields, of which four (style 'keep', assault, alert, keepKiller) exist only to keep the sites' differences, and `keepKiller` is an old bug written into a shared type. If commit 6 slips, that flag stays as permanent API. Make commit 6 the next PR, not an open follow-up.
  Dowód: Plan signature and site table: keepKiller is used only by blast (sabotage-loud.ts:159) and kill (strike.ts:200). 'keep' is used by the same two. After commit 5 three files still write lastHit* (deal-damage, strike.ts:181-185, carry-system.ts:81-86).
