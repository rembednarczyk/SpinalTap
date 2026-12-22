// ../engine/src/npr/detail-layers.ts
/** Every layer by its Poly Haven asset; files and tiles as `packages/app/public/textures/layers.json` has them. */
const DETAIL_LAYERS = {
	grey_plaster_02: {
		texture: "walls",
		channel: 0,
		metres: 1,
		amp: 0
	},
	medieval_red_brick: {
		texture: "walls",
		channel: 1,
		metres: 2,
		amp: .55
	},
	large_sandstone_blocks_01: {
		texture: "walls",
		channel: 2,
		metres: 3,
		amp: 0
	},
	concrete_wall_006: {
		texture: "walls",
		channel: 3,
		metres: 2,
		amp: 0
	},
	asphalt_02: {
		texture: "ground",
		channel: 0,
		metres: 3,
		amp: .3
	},
	concrete_pavement: {
		texture: "ground",
		channel: 1,
		metres: 1.8,
		amp: 0
	},
	grass_path_2: {
		texture: "ground",
		channel: 2,
		metres: 1,
		amp: 0
	},
	forest_ground_04: {
		texture: "ground",
		channel: 3,
		metres: 3.15,
		amp: 0
	},
	clay_roof_tiles_02: {
		texture: "roofs",
		channel: 0,
		metres: 2.5,
		amp: .35
	},
	corrugated_iron_02: {
		texture: "roofs",
		channel: 1,
		metres: 2.7,
		amp: .3
	},
	bitumen: {
		texture: "roofs",
		channel: 2,
		metres: 20,
		amp: 0
	},
	granite_tile: {
		texture: "roofs",
		channel: 3,
		metres: 2.3,
		amp: 0
	},
	weathered_planks: {
		texture: "extra",
		channel: 0,
		metres: 2,
		amp: .3
	},
	gray_rocks: {
		texture: "extra",
		channel: 1,
		metres: 1.8,
		amp: .3
	},
	cobblestone_floor_08: {
		texture: "extra",
		channel: 2,
		metres: 2,
		amp: .35
	},
	red_brick_03: {
		texture: "extra",
		channel: 3,
		metres: 1,
		amp: .55
	}
};
/** The file of each texture, relative to the textures folder. */
const DETAIL_FILES = {
	walls: "detail-walls.png",
	ground: "detail-ground.png",
	roofs: "detail-roofs.png",
	extra: "detail-extra.png"
};
/**
* A wall's surface the facade shader samples (uv2.y / 32 of a wall, ADR-0092): plaster, the map's
* brick or stone, the concrete of the post-war blocks, the sheet metal of a hall, a factory's dark clinker.
*/
const WALL_DETAIL = {
	plaster: 0,
	brick: 1,
	stone: 2,
	concrete: 3,
	metal: 4,
	clinker: 5
};
/** A roof's surface (uv2.y / 32 of a roof): clay tiles, sheet metal, copper, a flat roof's bitumen. */
const ROOF_DETAIL = {
	tile: 0,
	metal: 1,
	copper: 2,
	bitumen: 3
};
/** The layer of each wall and roof surface. */
const WALL_LAYER = {
	plaster: "grey_plaster_02",
	brick: "medieval_red_brick",
	stone: "large_sandstone_blocks_01",
	concrete: "concrete_wall_006",
	metal: "corrugated_iron_02",
	clinker: "red_brick_03"
};
const ROOF_LAYER = {
	tile: "clay_roof_tiles_02",
	metal: "corrugated_iron_02",
	copper: "corrugated_iron_02",
	bitumen: "bitumen"
};
const f = (v) => v.toFixed(4);
const mask = (c) => `vec4(${[
	0,
	1,
	2,
	3
].map((i) => i === c ? "1.0" : "0.0").join(", ")})`;
/**
* A GLSL chooser over a code: `name(code)` gives the layer's vec4 (channel mask) in `mask`, and
* returns vec2(1 / metres, amp). Selects, not branches: the texture is read once outside.
*/
const chooser = (name, layers) => {
	const lines = layers.map((l, i) => `  if (code < ${f(i + .5)}) { mask = ${mask(l.channel)}; return vec2(${f(1 / l.metres)}, ${f(l.amp)}); }`);
	const last = layers[layers.length - 1];
	return `vec2 ${name}(float code, out vec4 mask) {\n${lines.join("\n")}\n  mask = ${mask(last.channel)};\n  return vec2(${f(1 / last.metres)}, ${f(last.amp)});\n}`;
};
const byCode = (codes, layers) => Object.keys(codes).sort((a, b) => codes[a] - codes[b]).map((k) => DETAIL_LAYERS[layers[k]]);
/** The shader's part of the detail layers (with the DETAIL define): samplers, choosers, the grain. */
const DETAIL_GLSL = `
#ifdef DETAIL
uniform sampler2D detailWalls;
uniform sampler2D detailGround;
uniform sampler2D detailRoofs;
uniform sampler2D detailExtra;

#define detailTex(s, uv) texture2D(s, uv, 1.0)
float detailK(vec4 texel, vec4 mask, float amp) {
  float d = 0.5 - dot(texel, mask);
  return 1.0 - amp * (0.4 * smoothstep(0.13, 0.15, d) + 0.6 * smoothstep(0.23, 0.25, d));
}
${chooser("wallLayer", byCode(WALL_DETAIL, WALL_LAYER))}
${chooser("roofLayer", byCode(ROOF_DETAIL, ROOF_LAYER))}
#endif
`;
/** The GLSL constants of one layer: vec2(1 / metres, amp) and its channel mask. */
const layerGlsl = (asset) => {
	const l = DETAIL_LAYERS[asset];
	return {
		scale: `vec2(${f(1 / l.metres)}, ${f(l.amp)})`,
		mask: mask(l.channel)
	};
};
const TEXTURES = Object.keys(DETAIL_FILES);
/** A layer's number across the three files: four per file in their order, 0–11. */
const globalLayer = (asset) => {
	const l = DETAIL_LAYERS[asset];
	return TEXTURES.indexOf(l.texture) * 4 + l.channel;
};
/**
* The shader's part (CITYKIT with DETAIL): the swatch's code from its palette cell, the layer laid on
* the face's plane in metres (`facePlane`), one file read by the layer's number. The palette is the
* texture's top third; the atlas of labels and signs below it has no layers.
*/
const KIT_DETAIL_GLSL = `
#if defined(CITYKIT) && defined(DETAIL)
uniform sampler2D detailKit;
${chooser("anyLayer", Object.keys(DETAIL_LAYERS).sort((a, b) => globalLayer(a) - globalLayer(b)).map((a) => DETAIL_LAYERS[a]))}
float kitDetail(vec2 uv, vec3 p, vec3 n, float dist) {
  if (uv.y > 0.3333) return 1.0;
  vec2 cell = floor(vec2(uv.x, uv.y * 3.0) * ${16 .toFixed(1)});
  float code = floor(texture2D(detailKit, (cell + 0.5) / ${16 .toFixed(1)}).r * 255.0 + 0.5);
  if (code < 0.5) return 1.0;
  float number = code - 1.0;
  vec4 mask;
  vec2 l = anyLayer(number, mask);
  vec2 q = facePlane(p, n) * l.x;
  vec4 t = number < 3.5 ? detailTex(detailWalls, q) : number < 7.5 ? detailTex(detailGround, q) : number < 11.5 ? detailTex(detailRoofs, q) : detailTex(detailExtra, q);
  return detailK(t, mask, l.y * (1.0 - smoothstep(60.0, 160.0, dist)));
}
#endif
`;
Object.freeze({
	moveX: 0,
	moveZ: 0,
	lookYaw: 0,
	lookPitch: 0,
	sprint: false,
	crouch: false,
	fire: false,
	aim: false,
	interact: false,
	jump: false,
	toggleCamera: false,
	ability: false,
	useItem: false,
	toggleWeapon: false,
	reload: false,
	weaponSlot: 0,
	weaponCycle: 0,
	scan: false,
	quickhack: 0,
	dash: false
});
/** How steeply the cost of a level grows; the XP of later sources follows it (`xpLevelScale`). */
const CURVE_EXPONENT = 1.6;
/** XP from level `level` to the next one (0 at the cap). */
const xpToNext = (level) => level >= 30 || level < 1 ? 0 : Math.round(100 * level ** CURVE_EXPONENT);
(() => {
	const out = [0];
	for (let level = 1; level < 30; level++) out.push((out[out.length - 1] ?? 0) + xpToNext(level));
	return out;
})();
/** The gangers' SMG spray from before ADR-0015; kept as the NPC profile. */
const GANGER_SMG_SPREAD = {
	base: .055,
	crouch: .6,
	move: .04,
	sprint: .08,
	bloomPerShot: .01,
	bloomMax: .03,
	recovery: .04
};
const NO_SPREAD = {
	base: 0,
	crouch: 1,
	move: 0,
	sprint: 0,
	bloomPerShot: 0,
	bloomMax: 0,
	recovery: 1
};
/** Guard shared by the melee weapons; the blade parries a little longer. */
const MELEE_BLOCK = {
	arc: 1.05,
	melee: .25,
	projectile: .7,
	move: .55,
	parryWindow: .18,
	parryStun: 1.2
};
({ ...GANGER_SMG_SPREAD }), { ...GANGER_SMG_SPREAD }, { ...NO_SPREAD }, { ...MELEE_BLOCK }, { ...MELEE_BLOCK };
// ../../../../../../../../home/user/SpinalTap/packages/core/src/items/traits.ts
const trait = (id, table, effect) => ({
	id,
	label: `trait.${id}.name`,
	description: `trait.${id}.desc`,
	table,
	effect
});
const TRAIT_CATALOG = {
	silenced: trait("silenced", "firearm", { alertRadius: 10 }),
	match_barrel: trait("match_barrel", "firearm", { spread: .85 }),
	hot_loads: trait("hot_loads", "firearm", { damage: 1.1 }),
	quick_draw: trait("quick_draw", "firearm", { drawTime: .7 }),
	light_trigger: trait("light_trigger", "firearm", { interval: .92 }),
	weighted: trait("weighted", "melee", { damage: 1.12 }),
	balanced: trait("balanced", "melee", { drawTime: .7 }),
	long_reach: trait("long_reach", "melee", { range: .25 }),
	padded: trait("padded", "garment", { armor: 1 }),
	durable: trait("durable", "garment", { wear: .5 }),
	lightweight: trait("lightweight", "garment", { moveSpeed: .1 })
};
const TRAIT_IDS = Object.keys(TRAIT_CATALOG);
TRAIT_IDS.filter((t) => TRAIT_CATALOG[t].table === "firearm"), TRAIT_IDS.filter((t) => TRAIT_CATALOG[t].table === "melee"), TRAIT_IDS.filter((t) => TRAIT_CATALOG[t].table === "garment");
const reputationTier = (value) => {
	if (value <= -50) return "hostile";
	if (value < -10) return "wary";
	if (value <= 10) return "neutral";
	if (value < 50) return "friendly";
	return "trusted";
};
// ../../../../../../../../home/user/SpinalTap/packages/core/src/state/flags.ts
const killedFlag = (tag) => `killed:${tag}`;
/**
* A target taken down without a kill that counts as neutralized (decision of 13.12): a contract's
* mark or M0's courier knocked out. Read with `dead:<key>` by whatever waits for the target; one
* held so is woken by nobody.
*/
const downFlag = (key) => `down:${key}`;
// ../../../../../../../../home/user/SpinalTap/packages/core/src/quest/quest-graph.ts
const progressFlag = (event, stepId) => `${event}@${stepId}`;
// ../../../../../../../../home/user/SpinalTap/packages/core/src/story/story.ts
/** Flag raised by the sim once the act-I ending is resolved; the last quest step waits on it. */
const ACT_ONE_ENDING_FLAG = "act1_ending";
/** Flag raised by the sim once the act-II ending is resolved. */
const ACT_TWO_ENDING_FLAG = "act2_ending";
/** Flag raised by the sim once the act-III ending is resolved. */
const ACT_THREE_ENDING_FLAG = "act3_ending";
/** Which ending was reached, as a flag (`ending:aya`), so quest steps and NPC presence can follow it. */
const endingFlag = (id) => `ending:${id}`;
const recalledFlag = (id) => `recalled:${id}`;
// ../../../../../../../../home/user/SpinalTap/packages/core/src/quest/definitions.ts
const M0_TARGET_TAG = "hebi_courier";
/** The courier's key: knocked out (`down:courier`) he is as neutralized as killed (decision of 13.12). */
const M0_TARGET_KEY = "courier";
/** Raised when Kaito hands over the Unity-9 with the first job (not for a save that had it from the old start). */
const KAITO_PISTOL_FLAG = "kaito_pistol";
const QUEST_FIRST_CONTRACT = {
	id: "m0_first_contract",
	xp: 600,
	title: "quest.m0_first_contract.title",
	main: true,
	steps: [
		{
			id: "find_fixer",
			xp: 100,
			objective: "quest.m0_first_contract.find_fixer",
			target: { actor: "fixer" },
			completeWhen: {
				type: "flag",
				flag: "met_fixer"
			},
			rewards: [{
				type: "weapon",
				weapon: "unity9",
				loaded: 12,
				ammo: 48,
				flag: KAITO_PISTOL_FLAG
			}]
		},
		{
			id: "eliminate_courier",
			xp: 300,
			objective: "quest.m0_first_contract.eliminate_courier",
			completeWhen: {
				type: "any",
				of: [{
					type: "flag",
					flag: killedFlag(M0_TARGET_TAG)
				}, {
					type: "flag",
					flag: downFlag(M0_TARGET_KEY)
				}]
			},
			rewards: [{
				type: "memory",
				memoryId: "combat_reflex"
			}]
		},
		{
			id: "report_back",
			xp: 250,
			objective: "quest.m0_first_contract.report_back",
			target: { actor: "fixer" },
			completeWhen: {
				type: "flag",
				flag: "reported_back"
			},
			rewards: [{
				type: "eddies",
				amount: 500,
				debrief: true,
				deductions: [{
					label: "item.unity9.name",
					amount: 300,
					when: {
						type: "flag",
						flag: KAITO_PISTOL_FLAG
					}
				}]
			}, {
				type: "reputation",
				faction: "fixers",
				delta: 10
			}]
		}
	]
};
/**
* Main thread, act I. Each step recovers one memory fragment; the flashback scene (ink
* `recall_<memory>`) must be played before the next step can complete. Its XP (1350, 4600 before
* the balance test of ADR-0059 stage 8) is about three fifths of a level at levels 5 to 9, as act
* II's 7100 is at 16 to 23; the old amount was two levels there.
*/
const QUEST_ECHO = {
	id: "m3_echo",
	xp: 700,
	title: "quest.m3_echo.title",
	main: true,
	startsAfter: QUEST_FIRST_CONTRACT.id,
	steps: [
		{
			id: "echo_contract",
			xp: 150,
			objective: "quest.m3_echo.echo_contract",
			target: { actor: "fixer" },
			completeWhen: {
				type: "flag",
				flag: progressFlag("contract_completed", "echo_contract")
			},
			rewards: [{
				type: "memory",
				memoryId: "courier_case"
			}]
		},
		{
			id: "ask_mori",
			xp: 100,
			objective: "quest.m3_echo.ask_mori",
			target: { actor: "mori" },
			completeWhen: {
				type: "all",
				of: [{
					type: "flag",
					flag: recalledFlag("courier_case")
				}, {
					type: "flag",
					flag: "mori_module"
				}]
			},
			rewards: [{
				type: "memory",
				memoryId: "operating_table"
			}]
		},
		{
			id: "new_implant",
			xp: 150,
			objective: "quest.m3_echo.new_implant",
			target: { actor: "mori" },
			completeWhen: {
				type: "all",
				of: [{
					type: "flag",
					flag: recalledFlag("operating_table")
				}, {
					type: "flag",
					flag: progressFlag("cyberware_installed", "new_implant")
				}]
			},
			rewards: [{
				type: "memory",
				memoryId: "crash_night"
			}]
		},
		{
			id: "decide",
			xp: 250,
			objective: "quest.m3_echo.decide",
			target: { actor: "mori" },
			completeWhen: {
				type: "all",
				of: [{
					type: "flag",
					flag: recalledFlag("crash_night")
				}, {
					type: "flag",
					flag: ACT_ONE_ENDING_FLAG
				}]
			},
			rewards: [{
				type: "reputation",
				faction: "civilians",
				delta: 5
			}]
		}
	]
};
/** Raised by Ume (or Mori, after the "seki" ending) when they say where Ren sleeps. */
const REN_TRAIL_FLAG = "ren_trail";
/** Raised by Ren when he hands over the chip from the case. */
const MET_REN_FLAG = "met_ren";
/** Raised by Kaito when he tells who pays for the job on Ren. */
const KAGAMI_JOB_FLAG = "kagami_job";
/** Raised by Kurosawa's talk when Seki turns his offer down: the cleaners come out. */
const KAGAMI_AMBUSH_FLAG = "kagami_ambush";
/** Every cleaner is dead (the sim's `dead:<key>` flags). */
const CLEANERS_DOWN = {
	type: "all",
	of: [
		"kagami-cleaner-1",
		"kagami-cleaner-2",
		"kagami-cleaner-3"
	].map((k) => ({
		type: "flag",
		flag: `dead:${k}`
	}))
};
/**
* Main thread, act II (ADR-0023). Starts after "Echo"; its first step reads differently after
* the "seki" ending, where Mori sold the module. Ren's chip and Kaito's job each recover a memory
* whose flashback must be played before the next step can complete. The last step ends when
* the act-II ending is resolved: by Kurosawa (no fight) or by Ren once the cleaners are down.
*/
const QUEST_MIRROR = {
	id: "m3_lustro",
	xp: 3e3,
	title: "quest.m3_lustro.title",
	main: true,
	startsAfter: QUEST_ECHO.id,
	steps: [
		{
			id: "ren_trail",
			xp: 600,
			objective: "quest.m3_lustro.ren_trail",
			target: { actor: "ume" },
			variants: [{
				when: {
					type: "flag",
					flag: endingFlag("seki")
				},
				objective: "quest.m3_lustro.ren_trail.sold",
				target: { actor: "mori" }
			}],
			completeWhen: {
				type: "flag",
				flag: REN_TRAIL_FLAG
			},
			rewards: []
		},
		{
			id: "meet_ren",
			xp: 1e3,
			objective: "quest.m3_lustro.meet_ren",
			target: { actor: "ren" },
			completeWhen: {
				type: "flag",
				flag: MET_REN_FLAG
			},
			rewards: [{
				type: "memory",
				memoryId: "rooftop"
			}]
		},
		{
			id: "kaito_job",
			xp: 1e3,
			objective: "quest.m3_lustro.kaito_job",
			target: { actor: "fixer" },
			completeWhen: {
				type: "all",
				of: [{
					type: "flag",
					flag: recalledFlag("rooftop")
				}, {
					type: "flag",
					flag: KAGAMI_JOB_FLAG
				}]
			},
			rewards: [{
				type: "memory",
				memoryId: "last_call"
			}]
		},
		{
			id: "overpass",
			xp: 1500,
			objective: "quest.m3_lustro.overpass",
			target: { actor: "kurosawa" },
			variants: [{
				when: CLEANERS_DOWN,
				objective: "quest.m3_lustro.overpass.cleared",
				target: { actor: "ren" }
			}, {
				when: {
					type: "flag",
					flag: KAGAMI_AMBUSH_FLAG
				},
				objective: "quest.m3_lustro.overpass.ambush"
			}],
			completeWhen: {
				type: "all",
				of: [{
					type: "flag",
					flag: recalledFlag("last_call")
				}, {
					type: "flag",
					flag: ACT_TWO_ENDING_FLAG
				}]
			},
			rewards: []
		}
	]
};
/** The main thread in order (the game's whole list with the side jobs is `QUEST_DEFINITIONS`, `catalog.ts`). */
const MAIN_QUESTS = [
	QUEST_FIRST_CONTRACT,
	QUEST_ECHO,
	QUEST_MIRROR,
	{
		id: "m3_zrodlo",
		xp: 4e3,
		title: "quest.m3_zrodlo.title",
		main: true,
		startsAfter: QUEST_MIRROR.id,
		steps: [
			{
				id: "source_lead",
				xp: 800,
				objective: "quest.m3_zrodlo.source_lead",
				target: { actor: "ume" },
				variants: [{
					when: {
						type: "flag",
						flag: endingFlag("hebi")
					},
					objective: "quest.m3_zrodlo.source_lead.ren",
					target: { actor: "ren" }
				}, {
					when: {
						type: "flag",
						flag: endingFlag("kagami")
					},
					objective: "quest.m3_zrodlo.source_lead.kurosawa",
					target: { actor: "kurosawa-castle" }
				}],
				completeWhen: {
					type: "flag",
					flag: "castle_lead"
				},
				rewards: []
			},
			{
				id: "chapel",
				xp: 1500,
				objective: "quest.m3_zrodlo.chapel",
				target: { actor: "archivist" },
				completeWhen: {
					type: "flag",
					flag: "core_reached"
				},
				rewards: [{
					type: "memory",
					memoryId: "chapel"
				}]
			},
			{
				id: "core_choice",
				xp: 2e3,
				objective: "quest.m3_zrodlo.core_choice",
				target: { actor: "archivist" },
				completeWhen: {
					type: "all",
					of: [{
						type: "flag",
						flag: recalledFlag("chapel")
					}, {
						type: "flag",
						flag: ACT_THREE_ENDING_FLAG
					}]
				},
				rewards: []
			}
		]
	}
];
// ../../../../../../../../home/user/SpinalTap/packages/core/src/quest/side-quests.ts
/**
* The side jobs (ADR-0108): taken in a conversation (ink `start_quest`), each step ended by the
* flags its conversations raise. Plan: `docs/plany/zadania-poboczne.md`.
*/
/** "Wierni hologramu" on Plac po Farze: the hologram of St Michael's over the fara's foundations. */
const SQ_FAITHFUL_HOLOGRAM = "sq_faithful_hologram";
/**
* Its flags, raised by the ink (`sq-hologram.ink`, Hideo's branch in `m4-ulica.ink`). The last
* three are its endings, the state the world reads (who stands at the foundations, the hologram
* and Kagami's ad); `forged` and `bribed` say how the permit was kept.
*/
const FAITHFUL = {
	/** Hideo showed the shutdown order Tessen sent him with. */
	warrant: "faithful_warrant",
	/** Kurosawa made Kagami's offer for the church's scan. */
	offer: "faithful_offer",
	/** By the projector: keep the hologram on (the permit is still to get past Hideo). */
	planKeep: "faithful_plan_keep",
	/** By the projector: Seki took it to give to Tessen (Hideo is still to take it). */
	planHand: "faithful_plan_hand",
	/** Ending: the permit got past Hideo, the hologram stays on. */
	kept: "faithful_kept",
	forged: "faithful_forged",
	bribed: "faithful_bribed",
	/** Setsuko gave Seki the collection's envelope (with the plan to keep the hologram): the bribe needs it (G-1010). */
	envelope: "faithful_envelope",
	/** Ending: the scan went to Kagami, the hologram is dark for good. */
	sold: "faithful_sold",
	/** Ending: the projector went to Tessen, the sexton is gone. */
	surrendered: "faithful_surrendered"
};
const flag = (name) => ({
	type: "flag",
	flag: name
});
const SIDE_QUESTS = [{
	id: SQ_FAITHFUL_HOLOGRAM,
	title: "quest.sq_faithful_hologram.title",
	main: false,
	xp: 300,
	steps: [
		{
			id: "warrant",
			xp: 100,
			objective: "quest.sq_faithful_hologram.warrant",
			target: { actor: "hideo" },
			completeWhen: flag(FAITHFUL.warrant),
			rewards: []
		},
		{
			id: "kagami_offer",
			xp: 100,
			objective: "quest.sq_faithful_hologram.kagami_offer",
			target: { actor: "kurosawa-zamkowa" },
			variants: [
				{
					when: flag(ACT_THREE_ENDING_FLAG),
					objective: "quest.sq_faithful_hologram.kagami_offer",
					target: { actor: "kurosawa-zamkowa" }
				},
				{
					when: flag(endingFlag("kagami")),
					objective: "quest.sq_faithful_hologram.kagami_offer.castle",
					target: { actor: "kurosawa-castle" }
				},
				{
					when: flag(ACT_TWO_ENDING_FLAG),
					objective: "quest.sq_faithful_hologram.kagami_offer",
					target: { actor: "kurosawa-zamkowa" }
				},
				{
					when: flag(KAGAMI_AMBUSH_FLAG),
					objective: "quest.sq_faithful_hologram.kagami_offer.away",
					target: { actor: "kurosawa" }
				},
				{
					when: flag(KAGAMI_JOB_FLAG),
					objective: "quest.sq_faithful_hologram.kagami_offer.passage",
					target: { actor: "kurosawa" }
				}
			],
			completeWhen: flag(FAITHFUL.offer),
			rewards: []
		},
		{
			id: "projector",
			xp: 150,
			objective: "quest.sq_faithful_hologram.projector",
			target: { actor: "nao" },
			completeWhen: {
				type: "any",
				of: [
					flag(FAITHFUL.planKeep),
					flag(FAITHFUL.planHand),
					flag(FAITHFUL.sold)
				]
			},
			rewards: []
		},
		{
			id: "settle",
			xp: 250,
			objective: "quest.sq_faithful_hologram.settle",
			target: { actor: "hideo" },
			variants: [{
				when: flag(FAITHFUL.planHand),
				objective: "quest.sq_faithful_hologram.settle.hand",
				target: { actor: "hideo" }
			}],
			completeWhen: {
				type: "any",
				of: [
					flag(FAITHFUL.kept),
					flag(FAITHFUL.sold),
					flag(FAITHFUL.surrendered)
				]
			},
			rewards: [
				{
					type: "reputation",
					faction: "civilians",
					delta: 10,
					when: flag(FAITHFUL.kept)
				},
				{
					type: "reputation",
					faction: "tessen",
					delta: -10,
					when: flag(FAITHFUL.forged)
				},
				{
					type: "reputation",
					faction: "tessen",
					delta: -5,
					when: flag(FAITHFUL.bribed)
				},
				{
					type: "eddies",
					amount: 2e3,
					when: flag(FAITHFUL.sold)
				},
				{
					type: "reputation",
					faction: "kagami",
					delta: 10,
					when: flag(FAITHFUL.sold)
				},
				{
					type: "reputation",
					faction: "civilians",
					delta: -10,
					when: flag(FAITHFUL.sold)
				},
				{
					type: "reputation",
					faction: "tessen",
					delta: 5,
					when: flag(FAITHFUL.surrendered)
				}
			]
		}
	]
}];
[...MAIN_QUESTS, ...SIDE_QUESTS];
// ../../../../../../../../home/user/SpinalTap/packages/core/src/time/game-clock.ts
/** Minute of the day for an hour and minute, e.g. `hm(22, 30)` = 1350. */
const hm = (hour, minute = 0) => hour * 60 + minute;
hm(5), hm(7), hm(18), hm(20);
// ../../../../../../../../home/user/SpinalTap/packages/core/src/contracts/contracts.ts
/**
* Places where a contract sends Seki. Positions live in sim content. `text` is the catalog key of
* the place (ADR-0056), for the HUD and for the ink dialogues alike.
*/
const site = (id) => ({
	id,
	text: `contract.site.${id}`
});
const CONTRACT_SITES = {
	east_lot: site("east_lot"),
	koi_back: site("koi_back"),
	car_wash: site("car_wash"),
	south_gate: site("south_gate"),
	kanal_bridge: site("kanal_bridge"),
	hana_stall: site("hana_stall"),
	hebi_stash: site("hebi_stash"),
	raid_north: site("raid_north"),
	raid_east: site("raid_east"),
	docks_escort: site("docks_escort"),
	tessen_office: site("tessen_office"),
	quay_terminal: site("quay_terminal"),
	w3_hall: site("w3_hall")
};
Object.keys(CONTRACT_SITES);
// ../../../../../../../../home/user/SpinalTap/packages/core/src/items/loot.ts
/**
* Faction base table (plan §5.2), 100 in all. Mods share one weight of 3 between the three of
* them. A ganger's pistol and baton (ADR-0059 stage 6, the user's call), their weight taken from
* the scrap and the weapon parts.
*/
const HEBI_COMMON = [
	{
		item: "9mm",
		weight: 36,
		qty: [6, 14]
	},
	{
		item: "scrap",
		weight: 22,
		qty: [1, 2]
	},
	{
		item: "medkit",
		weight: 10,
		qty: [1, 1]
	},
	{
		item: "bandage",
		weight: 10,
		qty: [1, 1]
	},
	{
		item: "weapon_parts",
		weight: 6,
		qty: [1, 1]
	},
	{
		item: "hebi_smg",
		weight: 5,
		qty: [1, 1],
		rarity: "roll"
	},
	{
		item: "hebi_jacket",
		weight: 3,
		qty: [1, 1],
		rarity: "roll"
	},
	{
		item: "unity9",
		weight: 2,
		qty: [1, 1],
		rarity: "roll"
	},
	{
		item: "baton",
		weight: 2,
		qty: [1, 1],
		rarity: "roll"
	},
	{
		item: "suppressor",
		weight: 1,
		qty: [1, 1]
	},
	{
		item: "holo_sight",
		weight: 1,
		qty: [1, 1]
	},
	{
		item: "extended_mag",
		weight: 1,
		qty: [1, 1]
	},
	{
		item: "steady_grip",
		weight: 1,
		qty: [1, 1],
		rarity: "common"
	}
];
/**
* Corporate stores (ADR-0024): rifle rounds and medical supplies, the odd plate or chip. A guard's
* sidearm and baton (ADR-0059 stage 6) and, rarely, a neural implant off the stores' shelf or a
* cyberdeck of rolled tier (decision of 6.11), their weight taken from the rifle rounds (99 in
* all, as before).
*/
const TESSEN_COMMON = [
	{
		item: "556",
		weight: 28,
		qty: [10, 20]
	},
	{
		item: "medkit",
		weight: 14,
		qty: [1, 1]
	},
	{
		item: "datachip",
		weight: 12,
		qty: [1, 1]
	},
	{
		item: "bandage",
		weight: 10,
		qty: [1, 2]
	},
	{
		item: "weapon_parts",
		weight: 10,
		qty: [1, 2]
	},
	{
		item: "tessen_ar5",
		weight: 4,
		qty: [1, 1],
		rarity: "roll"
	},
	{
		item: "kevlar_pants",
		weight: 3,
		qty: [1, 1],
		rarity: "roll"
	},
	{
		item: "tessen_vest",
		weight: 2,
		qty: [1, 1],
		rarity: "roll"
	},
	{
		item: "unity9",
		weight: 2,
		qty: [1, 1],
		rarity: "roll"
	},
	{
		item: "baton",
		weight: 2,
		qty: [1, 1],
		rarity: "roll"
	},
	{
		item: "tessen_uniform",
		weight: 4,
		qty: [1, 1],
		rarity: "common"
	},
	{
		item: "tessen_overalls",
		weight: 2,
		qty: [1, 1],
		rarity: "common"
	},
	{
		item: "capacity_shard",
		weight: 1,
		qty: [1, 1]
	},
	{
		item: "synapse_booster",
		weight: 1,
		qty: [1, 1],
		rarity: "common"
	},
	{
		item: "kumo_cyberdeck",
		weight: 1,
		qty: [1, 1],
		rarity: "roll"
	},
	{
		item: "holo_sight",
		weight: 2,
		qty: [1, 1]
	},
	{
		item: "suppressor",
		weight: 1,
		qty: [1, 1]
	}
];
[...HEBI_COMMON], [...TESSEN_COMMON];
// ../../../../../../../../home/user/SpinalTap/packages/core/src/world/street-crimes.ts
/** Seconds before a stolen drone flies off and a kidnappers' van drives away (§3). */
const CRIME_GETAWAY_SECONDS = {
	droneTheft: 60,
	kidnap: 45
};
CRIME_GETAWAY_SECONDS.droneTheft, CRIME_GETAWAY_SECONDS.kidnap;
({
	story: {
		damageTaken: .5,
		npcAccuracy: .6,
		awareness: .6,
		reinforce: .5,
		npcHealth: .8,
		snipeTell: 1.6,
		npcPressure: .6,
		parryWindow: 1.5
	},
	normal: {
		damageTaken: 1,
		npcAccuracy: 1,
		awareness: 1,
		reinforce: 1,
		npcHealth: 1,
		snipeTell: 1,
		npcPressure: 1,
		parryWindow: 1
	},
	hard: {
		damageTaken: 1.4,
		npcAccuracy: 1.25,
		awareness: 1.3,
		reinforce: 1.5,
		npcHealth: 1.2,
		snipeTell: .8,
		npcPressure: 1.5,
		parryWindow: .8
	}
}).normal;
// ../../../../../../../../home/user/SpinalTap/packages/core/src/shop/ripperdoc.ts
const MULTIPLIER = {
	hostile: 1.5,
	wary: 1.25,
	neutral: 1,
	friendly: .9,
	trusted: .8
};
/**
* Traders never shut the door on reputation alone (ADR-0070): a hostile one charges half again
* and sells only the basics, a wary one adds a surcharge, friendly and trusted give a discount.
*/
const shopTerms = (reputation) => {
	const tier = reputationTier(reputation);
	return {
		multiplier: MULTIPLIER[tier],
		tier,
		stock: tier === "hostile" ? "basic" : "full"
	};
};
shopTerms(0);
Math.round(454) / 100;
2 * {
	min: .7,
	max: 2.5,
	step: .01
}.step;
// ../../../../../../../../home/user/SpinalTap/packages/core/src/world/step-norm.ts
/**
* The one norm of an outdoor step in the whole game (G-840): what the renderer lays a flight of
* the map's steps by and the glitch scan holds it to. A riser of 0.15 m on a tread of 0.32 m, the
* stride 2h + s of a granite flight; a flight runs at most `maxRun` risers before a landing.
*/
const STEP_NORM = {
	/** The riser a flight aims for (m). */
	riser: .15,
	/** The lowest and highest riser of the norm (m). */
	riserMin: .12,
	riserMax: .17,
	/** The stride 2h + s a flight's treads are cut to (m): 0.62 gives a tread of 0.32 on a riser of 0.15. */
	stride: .62,
	/** The stride's bounds (m). */
	strideMin: .6,
	strideMax: .66,
	/** The most risers of a flight between two landings. */
	maxRun: 12,
	/** The shortest landing (m): a level stretch shorter than this between two risers is a stretched tread. */
	landingMin: 1
};
/** The tread of a riser `h` by the norm's stride (m). */
const normTread = (h) => STEP_NORM.stride - 2 * h;
// ../engine/src/npr/toon-city.ts
/**
* Toon shader parts of the city from map data (ADR-0044), compiled in only with the FACADE or
* MAP_GROUND define, so every other material is unchanged. They paint in metres from the UVs
* the plans bake (`renderer/mapcity`), stepped like cels, and blend their detail out with
* distance so far grids do not shimmer.
*/
/**
* Facades: uv = (along the wall, up from the ground floor) in metres; uv2.x = storey in
* decimetres (integer) + 128 × the surface's detail layer (ADR-0092) + bay / 10, uv2.y = style (integer: window style, +8 shop front, 16 roof)
* + seed. `selfLit` runs 1 at night to 0.5 by day: lit windows follow it.
*/
const FACADE_GLSL = `
#ifdef FACADE
/** The wall's or roof's surface (ADR-0092): uv2.x / 128, as WALL_DETAIL and ROOF_DETAIL number them. */
float facadeMaterial(vec2 meta) {
  return floor((meta.x + 0.0005) / 128.0);
}

void facadeDecode(vec2 meta, out float storey, out float bay, out float style, out float shop, out float seed) {
  storey = (floor(meta.x + 0.0005) - 128.0 * facadeMaterial(meta)) / 10.0;
  // Quantised: an interpolated constant wobbles in its last bits, and hashes of it would sparkle.
  bay = floor(fract(meta.x) * 1000.0 + 0.5) / 100.0;
  float code = floor(meta.y + 0.0005);
  seed = (floor(fract(meta.y) * 256.0) + 0.5) / 256.0;
  shop = step(7.5, code) * (1.0 - step(15.5, code));
  style = code - 8.0 * shop;
}

/** Plaster: dark plinth, rusticated ground floor, pilasters, lintels and sills, grime under the cornices, roof tiles. */
vec3 facadePaint(vec3 albedo, vec2 q, vec2 meta, vec3 n, vec3 p, float dist) {
  float storey; float bay; float style; float shop; float seed;
  facadeDecode(meta, storey, bay, style, shop, seed);
  float near = 1.0 - smoothstep(50.0, 130.0, dist);
  float k = 1.0;
#ifdef DETAIL
  float fade = 1.0 - smoothstep(90.0, 220.0, dist);
  float mat = facadeMaterial(meta);
#endif
  if (style > 15.5) {
#ifdef DETAIL
    // Roofs (ADR-0092): the layer laid along the eave and up the slope, a flat roof's bitumen.
    float flatRoof = step(0.97, n.y);
    vec2 t = normalize(vec2(-n.z, n.x) + vec2(1e-5, 0.0));
    vec2 rq = mix(vec2(dot(p.xz, t), p.y / sqrt(max(1.0 - n.y * n.y, 0.05))), p.xz, flatRoof);
    vec4 rm;
    vec2 rl = roofLayer(mix(mat, 3.0, flatRoof), rm);
    k *= detailK(detailTex(detailRoofs, rq * rl.x), rm, rl.y * fade);
#else
    // Roofs: tile courses and a few repaired patches.
    k *= 0.86 + 0.14 * step(0.5, fract(p.y / 0.32 + 0.5 * step(0.5, fract((p.x + p.z) / 0.5)))) * near;
#endif
    k *= 1.0 - 0.12 * step(0.7, vnoise(p.xz * 0.3 + seed * 20.0));
    return albedo * k;
  }
  if (abs(n.y) > 0.5) return albedo * 0.9;
#ifdef DETAIL
  // Walls: the layer of the surface in metres along the wall and up it; a plastered wall stands on a stone plinth.
  float wcode = q.y < 0.55 && mat < 0.5 ? 2.0 : mat;
  vec4 wm;
  vec2 wl = wallLayer(wcode, wm);
  vec4 wt = wcode > 4.5 ? detailTex(detailExtra, q * wl.x) : wcode > 3.5 ? detailTex(detailRoofs, q * wl.x) : detailTex(detailWalls, q * wl.x);
  k *= detailK(wt, wm, wl.y * fade);
#endif
  if (q.y < 0.55) k *= 0.7;
  k -= 0.09 * step(0.6, vnoise(vec2(q.x * 0.7 + seed * 40.0, q.y * 0.07)));
  if (storey < 0.05) return albedo * k;
  float ground = storey * 1.25;
  float u = fract(q.x / bay);
  if (q.y < ground) {
    if (style < 1.5 || (style > 2.5 && style < 3.5)) k -= 0.16 * gridLine(q.y, 0.42, 0.022) * near;
  } else if (style < 3.5) {
    float fy = fract((q.y - ground) / storey);
    if (style < 1.5 && seed > 0.45) k += 0.09 * (1.0 - step(0.07, min(u, 1.0 - u)));
    float inBay = step(0.24, u) * step(u, 0.76);
    float lintel = inBay * step(0.81, fy) * step(fy, 0.88);
    float sill = inBay * step(0.17, fy) * step(fy, 0.22);
    k += 0.18 * max(lintel, sill) * near;
  }
#ifdef DETAIL
  // Large-panel blocks (ADR-0092 stage 3): a joint at each storey and
  // every second bay, between the windows.
  if (mat > 2.5 && mat < 3.5 && style > 5.5 && style < 6.5 && q.y > ground) {
    k -= 0.2 * max(gridLine(q.y - ground, storey, 0.02), gridLine(q.x, bay * 2.0, 0.02)) * near;
  }
#endif
  return albedo * k;
}

/** Window rectangle of a style in the cell (u across the bay, fy up the storey). */
float facadeWindow(float style, float u, float fy) {
  if (style < 1.5) return step(0.3, u) * step(u, 0.7) * step(0.24, fy) * step(fy, 0.8);
  if (style < 2.5) return step(0.1, u) * step(u, 0.9) * step(0.25, fy) * step(fy, 0.84);
  if (style < 3.5) return step(0.28, u) * step(u, 0.72) * step(0.2, fy) * step(fy, 0.86);
  if (style < 4.5) {
    // Lancet: a tall slot with a pointed head.
    float x = abs(u - 0.5) / 0.14;
    float head = 0.9 - 0.1 * x * x;
    return step(x, 1.0) * step(0.14, fy) * step(fy, head);
  }
  if (style < 5.5) return step(0.04, u) * step(u, 0.96) * step(0.56, fy) * step(fy, 0.8);
  return step(0.2, u) * step(u, 0.8) * step(0.3, fy) * step(fy, 0.76);
}

/** Glass of the windows and shop fronts: rgb, a = mask; glow = how much of it is self-lit. */
vec4 facadeGlass(vec2 q, vec2 meta, vec3 n, vec3 v, float dist, float night, out float glow) {
  glow = 0.0;
  float storey; float bay; float style; float shop; float seed;
  facadeDecode(meta, storey, bay, style, shop, seed);
  if (storey < 0.05 || style > 15.5 || abs(n.y) > 0.5) return vec4(0.0);
  float detail = 1.0 - smoothstep(120.0, 240.0, dist);
  float ground = storey * 1.25;
  float graze = pow(1.0 - abs(dot(n, v)), 2.0);
  vec3 dark = vec3(0.04, 0.055, 0.08) + vec3(0.06, 0.08, 0.12) * graze;
  float church = step(3.5, style) * step(style, 4.5);
  if (q.y < ground && shop > 0.5 && church < 0.5) {
    float sb = bay * (fract(seed * 3.1) > 0.5 ? 1.0 : 2.0);
    float c = floor(q.x / sb);
    float u = fract(q.x / sb);
    float top = ground - 0.85;
    float vit = step(0.05, u) * step(u, 0.95) * step(0.45, q.y) * step(q.y, top);
    float h = hash(vec2(c, seed * 53.0));
    vec3 shopCol = h > 0.82 ? vec3(0.35, 0.92, 1.0) : h > 0.66 ? vec3(1.0, 0.42, 0.78) : h > 0.5 ? vec3(0.75, 1.0, 0.6) : vec3(1.0, 0.8, 0.52);
    float shutter = step(0.8, hash(vec2(c, seed * 7.0))) * night;
    float lit = (1.0 - shutter) * (0.5 + 0.5 * night);
    float fall = clamp((q.y - 0.45) / max(top - 0.45, 0.5), 0.0, 1.0);
    vec3 col = mix(dark, shopCol * mix(1.2, 0.7, fall), lit);
    // Goods on shelves behind the glass.
    col *= 1.0 - 0.3 * step(0.55, fract(q.y / 0.5)) * step(0.4, hash(vec2(c, floor(q.y / 0.5)))) * lit;
    float frame = max(gridLine(u * sb, sb * 0.5, 0.035), gridLine(q.y - top + 0.55, 100.0, 0.03));
    col = mix(col, vec3(0.025, 0.03, 0.04), frame);
    if (shutter > 0.5) col = vec3(0.11, 0.12, 0.14) * (0.8 + 0.2 * step(0.5, fract(q.y / 0.12)));
    glow = vit * lit * (1.0 - frame);
    return vec4(col, vit);
  }
  float row = church > 0.5 ? 0.0 : floor((q.y - ground) / storey) + 1.0;
  float fy = church > 0.5 ? q.y / ground : (q.y < ground ? q.y / ground : fract((q.y - ground) / storey));
  if (church > 0.5 && q.y > ground) return vec4(0.0);
  float c = floor(q.x / bay);
  float u = fract(q.x / bay);
  float rect = facadeWindow(style, u, fy);
  // Gate of a tenement: one bay of the ground floor is a dark passage into the courtyard.
  if (row < 0.5 && church < 0.5 && style < 1.5) {
    float gate = step(abs(c - 1.0), 0.5) * step(0.35, hash(vec2(seed, 3.0)));
    rect = max(rect * (1.0 - gate), gate * step(0.16, u) * step(u, 0.84) * step(q.y, ground * 0.8) * step(0.0, q.y));
  }
  float share = (0.34 + 0.28 * fract(seed * 7.7)) * night;
  float floorOn = step(0.22, hash(vec2(row, seed * 91.0)));
  float r = hash(vec2(c, row) + seed * 137.0);
  float lit = step(1.0 - share, r) * floorOn * step(0.5, row + church);
  vec3 litCol = r > 0.96 ? vec3(1.0, 0.45, 0.8) : r > 0.9 ? vec3(0.55, 0.85, 1.0) : vec3(1.0, 0.72, 0.42);
  // Curtains and a half-drawn blind in some lit windows.
  litCol *= 1.0 - 0.45 * step(0.6, hash(vec2(c * 3.0, row))) * step(0.5, u);
  float mx = abs(u - 0.5) * bay;
  float mullion = (1.0 - step(0.03, mx)) * step(style, 3.5);
  float transom = (1.0 - step(0.03 / storey, abs(fy - 0.66))) * step(style, 1.5);
  vec3 col = mix(dark, litCol, lit);
  col = mix(col, vec3(0.03, 0.035, 0.045), max(mullion, transom) * detail);
  // Far away: the average glow of the grid instead of single windows.
  vec3 avg = mix(dark, vec3(1.0, 0.72, 0.42), share * 0.8);
  float mask = mix(0.3, rect, detail);
  glow = mix(share * 0.3, rect * lit, detail);
  return vec4(mix(avg, col, detail), mask);
}
#endif
`;
const rgb = (hex) => {
	const n = parseInt(hex.slice(1, 7), 16);
	return [
		(n >> 16 & 255) / 255,
		(n >> 8 & 255) / 255,
		(n & 255) / 255
	];
};
/**
* A flight of the map's steps (G-840): its colours, its surface codes and where it turns into
* one ramp. Past `far` (m from the camera) the vertex stage lifts each tread's back edge and each
* riser's foot by uv2.y, up the flight's nosings, and the treads take the mean colour of a tread
* and a riser of the norm: no row of dark risers, no ink line on each, from about 70 m on (the steps of a flight read clearly to some 60 m).
*/
const STEP_LOOK = {
	tread: "#77736c",
	riser: "#4f4b46",
	code: {
		tread: 9,
		riser: 10
	},
	far: [65, 75]
};
const glslVec3 = (c) => `vec3(${c.map((v) => v.toFixed(4)).join(", ")})`;
const tread = normTread(STEP_NORM.riser);
/** The colour of a flight from far: a tread's and a riser's, by their share of the flight's run up. */
const STEPS_MEAN = rgb(STEP_LOOK.tread).map((t, i) => (t * tread + rgb(STEP_LOOK.riser)[i] * STEP_NORM.riser) / (tread + STEP_NORM.riser));
/**
* The vertex stage's part for a flight (`STEP_LOOK`): from `far` the flight lies on its ramp. The
* normal is the ramp's for the geometry buffer, so the line art finds no crease at a riser; the
* shading takes a tread's up and a riser's face near, and the ramp's far.
*/
const STEPS_VERTEX_GLSL = `
#ifdef MAP_GROUND
uniform vec3 cameraPosition;
void stepsMorph(inout vec3 wp, inout vec3 n, vec2 meta) {
  float code = floor(meta.x + 0.5);
  if (code < ${STEP_LOOK.code.tread - .5}) return;
  float far = smoothstep(${STEP_LOOK.far[0].toFixed(1)}, ${STEP_LOOK.far[1].toFixed(1)}, length(cameraPosition - wp));
  vec3 face = code < ${STEP_LOOK.code.riser - .5} ? vec3(0.0, 1.0, 0.0) : normalize(vec3(n.x, 0.0, n.z) + vec3(1e-5, 0.0, 0.0));
  wp.y += meta.y * far;
  n = normalize(mix(face, n, far));
}
#endif
`;
const ASPHALT = layerGlsl("asphalt_02");
const PAVEMENT = layerGlsl("concrete_pavement");
const GRASS = layerGlsl("grass_path_2");
const EARTH = layerGlsl("forest_ground_04");
const GRANITE = layerGlsl("granite_tile");
const SETTS = layerGlsl("cobblestone_floor_08");
const BALLAST = layerGlsl("gray_rocks");
/**
* Ground surfaces: uv = metres in the surface's box (along, across), uv2.x = surface code
* (0 terrain, 1 road, 2 sidewalk, 3 square, 4 cobble, 5 footway, 6 grass, 7 rail, 8 kerb, 9 a
* step's tread, 10 its riser), uv2.y = width of a long strip (a railway's sleepers) or 0, on a
* step its lift onto the flight's ramp (`STEP_LOOK`); road markings are geometry (ADR-0052).
*/
const GROUND_GLSL = `${`
#ifdef DETAIL
float groundDetail(float code, vec2 q, vec2 w, float dist) {
  float fade = 1.0 - smoothstep(60.0, 160.0, dist);
  if (code > 7.5) return 1.0;
  if (code > 6.5) return detailK(detailTex(detailExtra, w * ${BALLAST.scale}.x), ${BALLAST.mask}, ${BALLAST.scale}.y * fade);
  if (code > 3.5 && code < 4.5) return detailK(detailTex(detailExtra, w * ${SETTS.scale}.x), ${SETTS.mask}, ${SETTS.scale}.y * fade);
  if (code > 2.5 && code < 3.5) return detailK(detailTex(detailRoofs, q * ${GRANITE.scale}.x), ${GRANITE.mask}, ${GRANITE.scale}.y * fade);
  bool slabs = (code > 1.5 && code < 2.5) || code > 4.5 && code < 5.5;
  vec2 l = code < 0.5 ? ${EARTH.scale} : code < 1.5 ? ${ASPHALT.scale} : slabs ? ${PAVEMENT.scale} : ${GRASS.scale};
  vec4 m = code < 0.5 ? ${EARTH.mask} : code < 1.5 ? ${ASPHALT.mask} : slabs ? ${PAVEMENT.mask} : ${GRASS.mask};
  return detailK(detailTex(detailGround, (slabs ? q : w) * l.x), m, l.y * fade);
}
#endif
`}
#ifdef MAP_GROUND
vec3 groundPaint(vec3 albedo, vec2 q, vec2 meta, vec3 p, float dist) {
  float code = floor(meta.x + 0.5);
  float near = 1.0 - smoothstep(25.0, 75.0, dist);
  vec2 w = p.xz;
  float k = 1.0;
  if (code > ${STEP_LOOK.code.tread - .5}) {
    // A flight: the stone's mottle, and from far the mean of its treads and risers.
    albedo = mix(albedo, ${glslVec3(STEPS_MEAN)}, smoothstep(${STEP_LOOK.far[0].toFixed(1)}, ${STEP_LOOK.far[1].toFixed(1)}, dist));
    k = 0.82 + 0.18 * step(0.5, vnoise(w * 0.35)) - 0.08 * step(0.7, vnoise(w * 1.7));
  } else if (code < 0.5) {
    k = 0.82 + 0.18 * step(0.5, vnoise(w * 0.35)) - 0.08 * step(0.7, vnoise(w * 1.7));
  } else if (code < 1.5) {
    k = 0.92 + 0.08 * step(0.6, vnoise(w * 0.3)) - 0.1 * step(0.74, vnoise(w * 0.07 + 3.0));
  } else if (code < 2.5) {
    // Sidewalk slabs of a metre, each its own shade (the comic version keeps them drawn, 19.11).
    k -= 0.24 * max(gridLine(q.x, 1.0, 0.018), gridLine(q.y, 1.0, 0.018)) * near;
    k += 0.06 * (hash(floor(q)) - 0.5);
  } else if (code < 3.5) {
    // Granite slabs in running bond.
    vec2 g = vec2(q.x / 1.2 + 0.5 * step(0.5, fract(q.y / 1.2)), q.y / 0.6);
    k -= 0.14 * max(gridLine(g.x, 1.0, 0.015), gridLine(g.y, 1.0, 0.03)) * near;
    k += 0.08 * (hash(floor(g)) - 0.5);
    // Bands of a darker stone every 6 m.
    k -= 0.07 * step(0.5, fract(q.y / 6.0)) * step(fract(q.y / 6.0), 0.6);
  } else if (code < 4.5) {
    // Old Town setts: small stones in courses, every stone its own shade.
    vec2 g = vec2(w.x / 0.2 + 0.5 * step(0.5, fract(w.y / 0.24)), w.y / 0.12);
    vec2 f = fract(g);
    float joint = 1.0 - step(0.12, min(min(f.x, 1.0 - f.x) * 1.6, min(f.y, 1.0 - f.y) * 0.9));
    k = 0.8 + 0.35 * hash(floor(g));
    float fine = 1.0 - smoothstep(12.0, 35.0, dist);
    k = mix(0.95, k, fine) - 0.3 * joint * fine;
  } else if (code < 5.5) {
    vec2 g = w / 0.3;
    float fine = 1.0 - smoothstep(12.0, 35.0, dist);
    k -= 0.14 * max(gridLine(g.x, 1.0, 0.05), gridLine(g.y + 0.5 * step(0.5, fract(g.x * 0.5)), 1.0, 0.05)) * fine;
  } else if (code < 6.5) {
    k = 0.75 + 0.3 * step(0.5, vnoise(w * 0.5)) + 0.12 * step(0.7, vnoise(w * 3.1));
  } else if (code < 7.5) {
    k = 0.8 + 0.2 * vnoise(w * 4.0);
    float sleeper = step(0.62, fract(q.x / 0.65)) * (1.0 - step(1.3, abs(q.y)));
    k = mix(k, 0.55, sleeper);
    float rail = step(0.68, abs(q.y)) * (1.0 - step(0.76, abs(q.y)));
    if (rail > 0.5) return vec3(0.62, 0.64, 0.68);
  }
#ifdef DETAIL
  k *= groundDetail(code, q, w, dist);
#endif
  return albedo * k;
}
#endif
`;
/** How far a mirrored ray may miss the lamp up or down and still catch its glow (rad). */
const STREAK_PITCH = .2;
/** Half-width of the streak (m) at the eye and per metre away from it: a fixed angle as seen. */
const STREAK_WIDTH = [.04, .014];
/** The same in GLSL: `lampStreaks(p, standing, hold)`, the lamps in `streakLamp` (xyz, w seed) and `streakColor`. */
const LAMP_STREAK_GLSL = `
uniform vec4 streakLamp[8];
uniform vec4 streakColor[8];
uniform float streakCount;
vec3 lampStreaks(vec3 p, float standing, float hold) {
  float shows = standing > 0.75 ? 1.0 : standing > 0.25 ? 0.55 : step(-0.5, hold) * 0.4;
  vec3 sum = vec3(0.0);
  if (shows <= 0.0) return sum;
  for (int i = 0; i < 8; i++) {
    if (float(i) >= streakCount) break;
    vec3 lamp = streakLamp[i].xyz;
    vec2 u = cameraPosition.xz - lamp.xz;
    float d = length(u);
    if (d < 1.0 || d > ${45 .toFixed(1)}) continue;
    u /= d;
    vec2 q = p.xz - lamp.xz;
    float along = dot(q, u);
    float s = d - along;
    float hl = lamp.y - p.y;
    float he = cameraPosition.y - p.y;
    if (along < 0.2 || s < 0.3 || hl <= 0.0 || he <= 0.0) continue;
    float k = floor(along / ${.4.toFixed(2)});
    float seed = streakLamp[i].w;
    float h1 = fract(sin(k * 12.9898 + seed * 78.233) * 43758.5453);
    float h2 = fract(sin(k * 39.346 + seed * 11.135) * 24634.6345);
    float w = (${STREAK_WIDTH[0].toFixed(3)} + ${STREAK_WIDTH[1].toFixed(3)} * s) * (0.6 + 0.8 * h1);
    float x = abs(q.y * u.x - q.x * u.y - (h2 - 0.5) * w) / w;
    float y = abs(atan(he / s) - atan(hl / along)) / ${STREAK_PITCH.toFixed(3)};
    float core = step(x, 0.5) * step(y, 0.4);
    float rim = step(x, 1.0) * step(y, 1.0);
    sum += streakColor[i].rgb * (core + rim) * 0.5;
  }
  return sum * shows;
}
`;
/**
* The field the streaks of the block city's signs and lamps read (no ground baked under them):
* a street holding water like a flat stretch of asphalt off the gutter.
*/
const STREET_FIELD_GLSL = `vec2(${16 .toFixed(1)}, 0.6)`;
/** Darkening of wet paving: 36% darker (ADR-0084: 30-40%). */
const WET_DARKEN = .64;
/**
* The dry street's shade (ADR-0112): the paving was tuned wet, so dry at full albedo it burnt to white
* at noon (Krakowskie, 30.11: 240-253 of 255). Dry paving is about a third lighter than wet, not more.
*/
const DRY_SHADE = .82;
/** Width of a lane (m) and the wheel tracks in it from its side nearer the kerb. */
const LANE = 3.5;
const TRACKS = [.95, 2.55];
/** The same in GLSL: `waterStanding(field, xz)`, field as baked. */
const WATER_GLSL = `
float waterHash(vec2 q) {
  vec2 p = fract(q * vec2(0.1031, 0.103));
  float d = p.x * (p.y + 33.33) + p.y * (p.x + 33.33);
  p += d;
  return fract((p.x + p.y) * p.x);
}
float waterValue(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = waterHash(i);
  float b = waterHash(i + vec2(1.0, 0.0));
  float c = waterHash(i + vec2(0.0, 1.0));
  float d = waterHash(i + vec2(1.0, 1.0));
  return a + (b - a) * f.x + (c - a) * f.y + (a - b - c + d) * f.x * f.y;
}
float waterLevel(vec2 field) {
  if (field.y < -0.5) return 0.0;
  if (field.x > ${16.5.toFixed(1)}) return ${.16.toFixed(2)} + 0.45 * field.y;
  float gutter = 1.0 - smoothstep(0.3, 0.65, field.x);
  float t = mod(field.x - 0.4, ${LANE.toFixed(1)});
  float rut = max(1.0 - smoothstep(0.1, 0.28, abs(t - ${TRACKS[0]})), 1.0 - smoothstep(0.1, 0.28, abs(t - ${TRACKS[1]})));
  rut *= smoothstep(0.8, 1.2, field.x) * (1.0 - smoothstep(9.0, 11.0, field.x));
  return 0.46 * gutter + 0.2 * rut + 0.45 * field.y;
}
float waterStanding(vec2 field, vec2 xz) {
  float n = field.x > ${16.5.toFixed(1)}
    ? 0.55 * waterValue(xz * 2.1 + 5.0) + 0.45 * waterValue(xz * 4.3 + 31.0)
    : 0.62 * waterValue(xz * 0.8) + 0.38 * waterValue(xz * 2.6 + 17.0);
  float s = smoothstep(0.0, 0.09, waterLevel(field) - (1.0 - n));
  return (step(0.15, s) + step(0.85, s)) * 0.5;
}
`;
/** Rain in the joints of the Old Town's setts (their grid as `groundPaint` lays it), near the eye. */
const SETT_JOINT_GLSL = `
float settJoint(vec2 w, float dist) {
  vec2 g = vec2(w.x / 0.2 + 0.5 * step(0.5, fract(w.y / 0.24)), w.y / 0.12);
  vec2 f = fract(g);
  float joint = 1.0 - step(0.12, min(min(f.x, 1.0 - f.x) * 1.6, min(f.y, 1.0 - f.y) * 0.9));
  return joint * (1.0 - smoothstep(12.0, 35.0, dist));
}
`;
// ../engine/src/npr/wet-reflection.ts
/**
* What the wet street mirrors of the probe (ADR-0036, G-1126): the probe's glow over a haze cut,
* in flat cel steps of brightness, the hue kept as the ratio of the channels (value scaling, as V
* in HSV), and a dim reflection grey: water in the dark mirrors the overcast sky, colour only
* where a neon or a sign is bright in it. Cut and stepped per channel, as before, the warm haze
* over the city, (0.40, 0.25, 0.20), came out pure red (1/6, 0, 0): dark red puddles like blood.
*/
/** The probe's haze under this brightness is cut away: the sky's own glow mirrors nothing. */
const WET_REFLECT_CUT = .18;
/** Stepped brightness from which a reflection starts and ends taking its colour. */
const WET_REFLECT_TINTED = [.15, .5];
/** The same in GLSL: `wetReflection(raw)`. */
const WET_REFLECTION_GLSL = `
vec3 wetReflection(vec3 raw) {
  float v = max(raw.r, max(raw.g, raw.b));
  float lit = floor(max(v - ${WET_REFLECT_CUT.toFixed(2)}, 0.0) * ${6 .toFixed(1)} + 0.3) / ${6 .toFixed(1)};
  float tint = smoothstep(${WET_REFLECT_TINTED[0].toFixed(2)}, ${WET_REFLECT_TINTED[1].toFixed(2)}, lit);
  return lit * mix(vec3(1.0), raw / max(v, 0.001), tint);
}
`;
// ../engine/src/npr/toon-shader.ts
/** Number of point lights the toon shader evaluates per fragment. */
const MAX_POINT_LIGHTS = 8;
/**
* Shared vertex stage. Supports Babylon instancing and GPU skinning through the standard
* includes (ShaderMaterial injects INSTANCES / NUM_BONE_INFLUENCERS defines per mesh), so
* imported glTF characters use the same material as procedural ones.
*/
const TOON_VERTEX = `
precision highp float;
attribute vec3 position;
attribute vec3 normal;
#ifdef UV1
attribute vec2 uv;
varying vec2 vUV;
#endif
#ifdef VERTEXCOLOR
attribute vec4 color;
varying vec4 vColor;
#endif
/** How wet the streets are (ADR-0112): the dressing's puddles sink under the ground as they dry (G-1047). */
uniform float wetness;
#ifdef UV2
attribute vec2 uv2;
varying vec2 vUV2;
#endif
#ifdef WATER_MASK
attribute vec2 uv3;
varying vec2 vWater;
#endif
#include<instancesDeclaration>
#include<bonesDeclaration>
#include<morphTargetsVertexGlobalDeclaration>
#include<morphTargetsVertexDeclaration>[0..maxSimultaneousMorphTargets]
uniform mat4 viewProjection;
uniform mat4 shadowMatrix;
varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec4 vShadowPos;
${STEPS_VERTEX_GLSL}

void main(void) {
  // Face expressions of imported models (blink, mouth) move positions only.
  vec3 positionUpdated = position;
  vec3 normalUpdated = normal;
#include<morphTargetsVertexGlobal>
#include<morphTargetsVertex>[0..maxSimultaneousMorphTargets]
#include<instancesVertex>
#include<bonesVertex>
  vec4 wp = finalWorld * vec4(positionUpdated, 1.0);
  vec3 nw = mat3(finalWorld) * normalUpdated;
#if defined(DRESS_FLAGS) && defined(VERTEXCOLOR)
  // A puddle of the dressing (G-1047): flagged 0.4 in the middle, 0.3 on the rim, 8 mm over the ground.
  // Drying, the rim sinks faster than the middle: the puddle shrinks from 80% wet and is gone under 33%.
  float puddleRim = step(0.27, color.a) * (1.0 - step(0.33, color.a));
  float puddleCore = step(0.37, color.a) * (1.0 - step(0.43, color.a));
  wp.y -= (1.0 - wetness) * (0.04 * puddleRim + 0.012 * puddleCore);
#endif
#ifdef MAP_GROUND
  vec3 onRamp = wp.xyz;
  stepsMorph(onRamp, nw, uv2);
  wp = vec4(onRamp, wp.w);
#endif
  vWorldPos = wp.xyz;
  vNormal = normalize(nw);
  vShadowPos = shadowMatrix * wp;
#ifdef UV1
  vUV = uv;
#endif
#ifdef VERTEXCOLOR
  vColor = color;
#endif
#ifdef UV2
  vUV2 = uv2;
#endif
#ifdef WATER_MASK
  vWater = uv3;
#endif
  gl_Position = viewProjection * wp;
}
`;
/**
* Cel shading after 1990s anime: two hard light bands, a hard moon shadow (cast shadow and
* terminator share one cool shadow colour), hard rim light, stepped highlights from street
* lights on wet surfaces, procedural lit windows on facades and distance fog.
*/
const TOON_FRAGMENT = `
precision highp float;
varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec4 vShadowPos;
#ifdef UV1
varying vec2 vUV;
#endif
#ifdef VERTEXCOLOR
varying vec4 vColor;
#endif
#ifdef UV2
varying vec2 vUV2;
#endif
#ifdef WATER_MASK
varying vec2 vWater;
/** District tint of wet paving and standing water (ADR-0084), a multiplier near white. */
uniform vec3 wetTint;
#endif
/** How wet the streets are (ADR-0112: \`Weather.wetness\` eased): 1 the rain's look of ADR-0084, 0 dry; read by every variant. */
uniform float wetness;
#ifdef TEXTURE
uniform sampler2D baseSampler;
#endif

uniform vec3 cameraPosition;
uniform vec3 baseColor;
uniform vec3 emissiveColor;
uniform vec3 shadeColor;
uniform vec3 sunDir;
uniform vec3 sunColor;
uniform vec3 ambientColor;
uniform vec3 rimColor;
uniform float rimStrength;
/** District rim colour (ADR-0030): rgb mixed over the preset rim by a. */
uniform vec4 rimTint;
uniform float gloss;
uniform float windows;
/** Character fill light: a banded key from the camera side so faces read at night. */
uniform float fill;
uniform vec3 fillColor;
uniform vec3 fogColor;
uniform float fogDensity;
uniform vec4 pointPos[8];
uniform vec4 pointColor[8];
/** Ground rectangle each light reaches (min x, min z, max x, max z), as pointLightAt in toon-point-lights. */
uniform vec4 pointClip[8];
/** The storey each light reaches (min y, max y). */
uniform vec2 pointClipY[8];
uniform float pointCount;
uniform sampler2D shadowSampler;
/** The moving casters' depth while the statics are kept in shadowSampler (shadow-maps.ts). */
uniform sampler2D shadowMovingSampler;
/** x: depth bias, y: texel size, z: shadow strength (0 disables). */
uniform vec3 shadowParams;
#ifdef SHEET
/** Painted shade of a character: colour of the shade and of the deepest shade by what the material paints. */
uniform vec3 sheetShade;
uniform vec3 sheetDeep;
/** x: exposure, y: share of the character fill, z: light behind, w: lamps' share. */
uniform vec4 sheetParams;
#ifdef SHEET_MAP
/** Shade painted into the face (occlusion map of the file): 128 neutral, darker falls into shade sooner. */
uniform sampler2D shadeSampler;
#endif
#endif
/** Muzzle flash: xyz position, w intensity (0 = off). Warm, short range, no shadow. */
uniform vec4 flashLight;
/** City kit: brightness of self-lit swatches (1 at night, dimmer by day). */
uniform float selfLit;
/** Halftone fade of this mesh (body-dither.ts): 0 solid .. 1 gone. */
uniform float dither;
#ifdef ENV_REFLECT
/** Static wet-asphalt probe (ADR-0036): neon, signs, far city and sky, seen from under the street. */
uniform samplerCube envSampler;
uniform float envStrength;
#endif

float band(float x) {
  return smoothstep(0.03, 0.07, x) * 0.55 + smoothstep(0.42, 0.47, x) * 0.45;
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

/** World coordinates across a face: (along, up) on walls, (x, z) on floors and roofs. */
vec2 facePlane(vec3 p, vec3 n) {
  vec3 a = abs(n);
  if (a.y > 0.5) return p.xz;
  return vec2(a.x > 0.5 ? p.z : p.x, p.y);
}

/** 1 on a line of half width w (metres) at every multiple of period, 0 elsewhere; hard edged. */
float gridLine(float x, float period, float w) {
  float d = abs(fract(x / period + 0.5) - 0.5) * period;
  return 1.0 - step(w, d);
}
${DETAIL_GLSL}${KIT_DETAIL_GLSL}${FACADE_GLSL}${GROUND_GLSL}
${WATER_GLSL}${WET_REFLECTION_GLSL}
#ifdef WATER_MASK
${SETT_JOINT_GLSL}
${LAMP_STREAK_GLSL}
#endif
#if defined(CONCRETE_PANELS) || defined(METAL_PANELS)
/**
 * Procedural surface of bare structures (ADR-0027): poured concrete with formwork seams, tie
 * holes and grime streaks, or ribbed sheet metal with panel seams, rivets and rust runs.
 * Stepped values, no gradients, so it reads as painted cels; fades out with distance.
 */
vec3 surfacePattern(vec3 albedo, vec3 p, vec3 n, float dist) {
  vec2 q = facePlane(p, n);
  float near = 1.0 - smoothstep(22.0, 55.0, dist);
  bool wall = abs(n.y) < 0.5;
  float k = 1.0;
#ifdef CONCRETE_PANELS
  float blotch = step(0.58, vnoise(q * 0.45 + 3.7));
  k -= 0.07 * blotch;
  float seam = max(gridLine(q.x, 1.8, 0.018), wall ? gridLine(q.y, 0.9, 0.014) : gridLine(q.y, 1.8, 0.018));
  vec2 c = fract(q / vec2(0.9, 0.45));
  float tie = wall ? (1.0 - step(0.035, length((c - 0.5) * vec2(0.9, 0.45)))) : 0.0;
  // Grime runs down from ledges and seams.
  float streak = wall ? step(0.66, vnoise(vec2(q.x * 2.2, q.y * 0.12 + 11.0))) * step(0.45, fract(q.y / 0.9)) : 0.0;
  k -= 0.1 * streak;
  k -= 0.32 * max(seam, tie) * near;
  // Damp foot of walls standing on the street.
  if (wall) k -= 0.12 * (1.0 - step(0.55, p.y));
  return albedo * max(k, 0.4);
#else
  if (wall) {
    float rib = step(0.5, fract(q.x / 0.22));
    k += (rib - 0.5) * 0.16 * near;
    float panel = max(gridLine(q.x, 2.4, 0.02), gridLine(q.y, 1.2, 0.02));
    float rivet = gridLine(q.y, 1.2, 0.06) * gridLine(q.x, 0.22, 0.03);
    k -= 0.35 * panel * near;
    k += 0.12 * rivet * near;
    float rust = step(0.62, vnoise(vec2(q.x * 1.3, q.y * 0.18 + 5.0)));
    vec3 col = mix(albedo, albedo * vec3(1.25, 0.82, 0.62), 0.55 * rust);
    return col * k;
  }
  // Floors: tread plate in a diamond lattice.
  float tread = gridLine(q.x + q.y, 0.18, 0.012) * gridLine(q.x - q.y, 0.18, 0.04);
  k += 0.14 * tread * near;
  k -= 0.3 * max(gridLine(q.x, 1.2, 0.015), gridLine(q.y, 1.2, 0.015)) * near;
  return albedo * k;
#endif
}
#endif

#ifdef CITYKIT
/**
 * Storefront glass of the city kit (ADR-0027): mullions, a transom and a kick plate, shelving
 * inside, a roller shutter half down on some bays and light falling off towards the top.
 */
vec3 shopGlass(vec3 glow, vec3 p, vec3 n) {
  vec2 q = facePlane(p, n);
  float bay = floor(q.x / 1.3);
  float h = hash(vec2(bay, 7.0));
  float y = q.y;
  float k = mix(1.15, 0.55, smoothstep(0.2, 3.2, y));
  // Shelves and goods behind the glass.
  k *= 1.0 - 0.35 * step(0.5, fract(y / 0.55)) * step(y, 2.0) * step(0.3, hash(vec2(bay, floor(y / 0.55))));
  // Roller shutter pulled half down on a few bays.
  float shutter = step(0.62, h) * step(2.6 - h * 1.4, y);
  k = mix(k, 0.16 + 0.1 * step(0.5, fract(y / 0.12)), shutter);
  vec3 col = glow * k;
  float frame = max(gridLine(q.x, 1.3, 0.045), max(gridLine(y - 2.35, 100.0, 0.05), gridLine(y - 0.32, 100.0, 0.04)));
  col = mix(col, vec3(0.03, 0.035, 0.045), frame);
  if (y < 0.28) col = vec3(0.05, 0.055, 0.065);
  return col;
}
#endif

/** The nearer caster of the two maps: what one map drawn with every caster holds. */
#ifdef SHEET
#define LIT vec2
/** Characters read the two maps apart: x the city's shadow, y the characters' own. */
vec2 shadowTap(vec2 uv, float d) {
  return vec2(step(d, texture2D(shadowSampler, uv).r), step(d, texture2D(shadowMovingSampler, uv).r));
}
bool shadowEdge(vec2 x) { return (x.x > 0.0 && x.x < 4.0) || (x.y > 0.0 && x.y < 4.0); }
#else
#define LIT float
float shadowTap(vec2 uv, float d) {
  return step(d, min(texture2D(shadowSampler, uv).r, texture2D(shadowMovingSampler, uv).r));
}
bool shadowEdge(float x) { return x > 0.0 && x < 4.0; }
#endif

/**
 * 1 = lit by the moon, 0 = in shadow. PCF over a 3-texel box (4x4 taps, bilinear weights at the
 * rim): its half-way line runs much straighter along a slanted edge than a 2x2 one, which kept the
 * texels' stairs. Only where the inner 2x2 taps disagree (the edge) are the outer 12 read, so the
 * rest of the screen pays the 4 taps it always did. The result is cut back to a hard cel edge
 * about one screen pixel wide (fwidth), not a fixed share of a texel that grew into a smear up close.
 */
LIT moonShadow() {
  if (shadowParams.z <= 0.0) return LIT(1.0);
  vec3 p = vShadowPos.xyz / vShadowPos.w;
  vec2 uv = p.xy * 0.5 + 0.5;
  // Outside the square: lit. No early return, fwidth below needs every pixel of the quad.
  float outside = step(0.5, max(abs(uv.x - 0.5), abs(uv.y - 0.5)));
  float d = mix(p.z * 0.5 + 0.5 - shadowParams.x, -1.0, outside);
  float t = shadowParams.y;
  vec2 tc = uv / t - 0.5;
  vec2 f = fract(tc);
  vec2 g = 1.0 - f;
  vec2 base = (floor(tc) + 0.5) * t;
  LIT inner = shadowTap(base, d) + shadowTap(base + vec2(t, 0.0), d) + shadowTap(base + vec2(0.0, t), d) + shadowTap(base + vec2(t, t), d);
  LIT lit = inner * 0.25;
  if (shadowEdge(inner)) {
    LIT rim = g.y * (g.x * shadowTap(base + vec2(-t, -t), d) + shadowTap(base + vec2(0.0, -t), d) + shadowTap(base + vec2(t, -t), d) + f.x * shadowTap(base + vec2(2.0 * t, -t), d));
    rim += f.y * (g.x * shadowTap(base + vec2(-t, 2.0 * t), d) + shadowTap(base + vec2(0.0, 2.0 * t), d) + shadowTap(base + vec2(t, 2.0 * t), d) + f.x * shadowTap(base + vec2(2.0 * t, 2.0 * t), d));
    rim += g.x * (shadowTap(base + vec2(-t, 0.0), d) + shadowTap(base + vec2(-t, t), d)) + f.x * (shadowTap(base + vec2(2.0 * t, 0.0), d) + shadowTap(base + vec2(2.0 * t, t), d));
    lit = (inner + rim) / 9.0;
  }
  LIT w = clamp(fwidth(lit) * 0.6, 0.01, 0.15);
  return mix(LIT(1.0), smoothstep(0.5 - w, 0.5 + w, lit), shadowParams.z);
}

void main(void) {
  // Dots of a 4 px grid grow with the fade and are left out (G-275): screen-door, no blending.
  if (dither > 0.0 && length(fract(gl_FragCoord.xy * 0.25) - 0.5) < dither * 0.71) discard;
  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(cameraPosition - vWorldPos);

  vec3 albedo = baseColor;
#ifdef TEXTURE
  vec4 texel = texture2D(baseSampler, vUV);
#ifdef SHEET
  // The file's textures come from sRGB buffers, linear here; the paint is mixed and shown as it was painted.
  texel.rgb = pow(texel.rgb, vec3(0.4545));
#ifdef ALPHATEST
  if (texel.a < 0.5) discard;
#endif
#endif
#ifdef TINT
  // Garment colour (ADR-0015 E7): the cloth's shading kept as brightness, the hue from baseColor.
  // A cut-out texel takes the tint too: its brightness floor would light up the key below, a
  // magenta fringe round tinted hair and cloth (ADR-0076).
  albedo *= 0.3 + 0.85 * dot(texel.rgb, vec3(0.299, 0.587, 0.114));
#else
#ifdef ALPHATEST
  // Cut-out hair strands, lashes and brows; the toon pass stays opaque.
  if (texel.a < 0.5) albedo = vec3(1.0, 0.0, 1.0);
#endif
  albedo *= texel.rgb;
#endif
#endif
#ifdef CITYKIT
  // City kit palette (ADR-0022): alpha 0.5 marks walls and paint tinted per building by the
  // vertex colour, alpha 0 self-lit windows and neon.
  float tinted = step(0.3, texel.a) * (1.0 - step(0.75, texel.a));
  float selfLitMask = 1.0 - step(0.25, texel.a);
#ifdef VERTEXCOLOR
  albedo *= mix(vec3(1.0), vColor.rgb, tinted);
#endif
#ifdef DETAIL
  albedo *= kitDetail(vUV, vWorldPos, n, length(cameraPosition - vWorldPos));
#endif
#else
#ifdef VERTEXCOLOR
  albedo *= vColor.rgb;
#endif
#endif
  float dist = length(cameraPosition - vWorldPos);
#ifdef FACADE
  albedo = facadePaint(albedo, vUV, vUV2, n, vWorldPos, dist);
#endif
#ifdef MAP_GROUND
  albedo = groundPaint(albedo, vUV, vUV2, vWorldPos, dist);
#endif
#if defined(CONCRETE_PANELS) || defined(METAL_PANELS)
  albedo = surfacePattern(albedo, vWorldPos, n, dist);
#endif

  float g = gloss;
#if defined(DRESS_FLAGS) && defined(VERTEXCOLOR)
  // Dressing flags in the vertex alpha (ADR-0027): 1 painted, 0.66 glass, 0.5 wet, 0 self-lit. The
  // wet street dries with the weather (ADR-0112), glass and water stay a mirror.
  float wetFlag = step(0.25, vColor.a) * (1.0 - step(0.58, vColor.a));
  float glassFlag = step(0.58, vColor.a) * (1.0 - step(0.75, vColor.a));
  float litFlag = 1.0 - step(0.25, vColor.a);
  float shiny = wetFlag * wetness + glassFlag;
  g = mix(gloss, 1.8, shiny);
#endif
  // Highlights of the street lights: tight on glass and standing water, broad on the wet street.
  float shine = 18.0;
#ifdef WATER_MASK
  // Three zones (ADR-0084): the whole street wet in the rain, darker and with a broad sheen;
  // standing water where the mask says, nearly black and a mirror; its soft rim a step between.
  float code = floor(vUV2.x + 0.5);
  float standing = waterStanding(vWater, vWorldPos.xz) * wetness;
  // The setts' joints hold the rain: darker and glinting all over the wet Old Town.
  float joint = code > 3.5 && code < 4.5 ? step(0.5, settJoint(vWorldPos.xz, dist)) * step(-0.5, vWater.y) * wetness : 0.0;
  float soak = code > 5.5 ? 0.45 : 1.0;
  // Wet is only darker, no colour of its own; the district's tint is in the standing water alone.
  // A drying street (ADR-0112) eases back to the dry paint and its own gloss.
  albedo *= mix(mix(1.0, ${DRY_SHADE.toFixed(2)}, soak), mix(1.0, ${WET_DARKEN.toFixed(2)}, soak), wetness) * (1.0 - 0.45 * joint);
  albedo = mix(albedo, albedo * 0.2 * wetTint, standing);
  g = mix(g, mix(max(max(g * 0.5, 0.75 * soak), 1.4 * joint), 1.8, standing), wetness);
  shine = mix(shine, mix(mix(7.0, 22.0, joint), 22.0, standing), wetness);
#endif

#ifdef SHEET
  // The key stands on the sun's side of the view, two thirds towards the camera, so the shade falls in
  // large shapes and on the side the city's does; the city's shadow only dims it.
  vec3 sun = normalize(sunDir);
  vec3 eye = normalize(vec3(v.x, 0.0, v.z) + 1e-4);
  vec3 side = vec3(eye.z, 0.0, -eye.x);
  float s = dot(sun, side);
  side *= s / (abs(s) + 0.08);
  float turn = dot(n, normalize(eye * 0.64 + side * 0.6 + vec3(0.0, 0.5, 0.0)));
#ifdef SHEET_MAP
  turn += (texture2D(shadeSampler, vUV).r * 255.0 - 128.0) / 80.0;
#endif
  float soft = max(0.012, fwidth(turn) * 0.7);
  vec2 thrown = moonShadow();
  float moon = smoothstep(0.12 - soft, 0.12 + soft, turn) * mix(1.0, thrown.y, smoothstep(0.0, 0.2, dot(n, sun)));
  float deep = smoothstep(0.62 - soft, 0.62 + soft, -turn) * (1.0 - moon);
  vec3 lit = ambientColor + sunColor * mix(0.3, 1.0, thrown.x) + fillColor * fill * sheetParams.y;
#else
  float moon = band(max(dot(n, normalize(sunDir)), 0.0)) * moonShadow();
  vec3 lit = ambientColor * (1.0 + fill) + sunColor * moon;
  if (fill > 0.0) {
    vec3 key = normalize(v + vec3(0.0, 0.35, 0.0));
    // Wrapped: anything roughly facing the camera lands in the lit band (flat anime faces).
    float k = band(max(dot(n, key), 0.0) * 0.6 + 0.4 * step(0.0, dot(n, v)));
    lit += fillColor * k * fill;
    moon = max(moon, k * fill * 0.8);
  }
#endif
  vec3 spec = vec3(0.0);

  for (int i = 0; i < 8; i++) {
    if (float(i) >= pointCount) break;
    vec3 toL = pointPos[i].xyz - vWorldPos;
    float d = length(toL);
    vec3 l = toL / max(d, 0.0001);
    float att = clamp(1.0 - d / pointPos[i].w, 0.0, 1.0);
    att *= att;
    vec4 clip = pointClip[i];
    att *= step(clip.x, vWorldPos.x) * step(vWorldPos.x, clip.z) * step(clip.y, vWorldPos.z) * step(vWorldPos.z, clip.w);
    att *= step(pointClipY[i].x, vWorldPos.y) * step(vWorldPos.y, pointClipY[i].y);
    float ndl = max(dot(n, l), 0.0);
#ifdef SHEET
    lit += pointColor[i].rgb * pointColor[i].a * att * (0.45 + 0.55 * smoothstep(0.2, 0.24, ndl)) * sheetParams.w;
#else
    lit += pointColor[i].rgb * pointColor[i].a * band(ndl * att * 1.8);
#endif
    // A face turned from the light gets no highlight of it: else a lamp over a ceiling glows
    // on its underside along the eye's line to it (G-490).
    if (g > 0.0 && ndl > 0.0) {
      vec3 h = normalize(l + v);
      float s = pow(max(dot(n, h), 0.0), shine) * att;
      spec += pointColor[i].rgb * pointColor[i].a * smoothstep(0.18, 0.22, s) * g;
    }
  }

#ifdef ENV_REFLECT
  // Wet ground mirrors the probe in a few flat steps (cel paint), strongest in the puddles and
  // at grazing angles; walls and dry dressing stay matte.
  float wetK = min(g, 1.0);
#if defined(DRESS_FLAGS) && defined(VERTEXCOLOR)
  wetK = shiny;
#endif
  // Standing water mirrors fully, the wet street a dim blur of it; without the mask, glass-like
  // surfaces (puddles of the dressing, the harbour) are standing water and the rest wet.
#ifdef WATER_MASK
  wetK = max(wetK, standing);
  float puddle = mix(0.7, 1.0, standing);
#else
  // The game's own asphalt (no field baked): the street's mask, the lamps' glow clear on all of it.
  float puddle = max(step(1.5, g), mix(0.45, 1.0, waterStanding(${STREET_FIELD_GLSL}, vWorldPos.xz)) * wetness);
#endif
  if (wetK > 0.4 && n.y > 0.6 && envStrength > 0.0) {
    vec3 r = reflect(-v, n);
    r.y = abs(r.y);
    // Only what glows, in flat steps of brightness; a dim reflection is grey, not the haze's red (G-1126).
    vec3 env = wetReflection(textureCube(envSampler, r).rgb);
#ifdef WATER_MASK
    // The merely wet street mirrors no probe: its lights without parallax were stray dots of neon.
    env *= step(0.25, standing);
#endif
    float graze = 0.25 + 0.75 * pow(1.0 - max(dot(n, v), 0.0), 3.0);
    spec += env * envStrength * puddle * graze * wetK;
  }
#endif
#ifdef WATER_MASK
  spec += lampStreaks(vWorldPos, standing, vWater.y) * wetness;
#endif

  if (flashLight.w > 0.0) {
    vec3 toF = flashLight.xyz - vWorldPos;
    float fd = length(toF);
    float fatt = clamp(1.0 - fd / 9.0, 0.0, 1.0);
    lit += vec3(1.0, 0.78, 0.45) * flashLight.w * band(max(dot(n, toF / max(fd, 0.001)), 0.0) * fatt * fatt * 2.0) * 1.6;
  }

  // Shadow side takes a cool tint instead of just getting darker (cel paint convention).
#ifdef SHEET
  // The sum of the lights is brought under white with two thirds of its hue; the shade is a share of it.
  float peak = max(max(lit.r, max(lit.g, lit.b)), 1e-3);
  lit = mix(lit / peak, vec3(1.0), 0.35) * (1.0 - exp(-sheetParams.x * peak));
  vec3 paint = albedo * mix(mix(sheetShade, sheetDeep, deep), vec3(1.06, 1.0, 0.93), moon);
#else
  vec3 paint = mix(albedo * shadeColor, albedo, clamp(moon, 0.0, 1.0));
#endif
  vec3 color = paint * lit + spec + emissiveColor;

  float fres = 1.0 - max(dot(n, v), 0.0);
#ifdef SHEET
  // A light behind the figure, across from the key: a hard sliver on one side only.
  float back = smoothstep(0.6, 0.63, fres) * smoothstep(0.42, 0.46, dot(n, normalize(vec3(0.0, 0.25, 0.0) - eye * 0.62 - side * 0.7)));
  color = mix(color, (albedo * 0.3 + mix(rimColor, rimTint.rgb, rimTint.a) * 0.7) * max(lit.r, lit.b), back * sheetParams.z * step(0.01, rimStrength));
#else
  color += mix(rimColor, rimTint.rgb, rimTint.a) * smoothstep(0.66, 0.7, fres) * rimStrength * (0.35 + 0.65 * moon);
#endif

  if (windows > 0.5 && abs(n.y) < 0.5) {
    float u = abs(n.x) > 0.5 ? vWorldPos.z : vWorldPos.x;
    vec2 g = vec2(u / 2.4, (vWorldPos.y - 3.2) / 3.2);
    vec2 cell = floor(g);
    vec2 f = fract(g);
    float inWin = step(0.22, f.x) * step(f.x, 0.78) * step(0.3, f.y) * step(f.y, 0.75) * step(0.0, cell.y);
    float h = hash(cell + n.xz * 17.0);
    vec3 winColor = h > 0.9 ? vec3(0.4, 0.95, 1.0) : vec3(1.0, 0.7, 0.42);
    color = mix(color, winColor * 0.85, inWin * step(0.62, h));
  }

#ifdef CITYKIT
  // Lit windows and neon keep their colour and carry a little further through the haze.
  // Alpha just above 0 marks storefront glass, which gets frames and shelving.
  vec3 glowColor = texel.rgb;
  if (texel.a > 0.06 && texel.a < 0.25) glowColor = shopGlass(glowColor, vWorldPos, n);
  float glowLevel = 1.0;
#ifdef VERTEXCOLOR
  // How bright it glows (ADR-0134 stage 2): 1 on every vertex of the kit, a car's rear lamps' glass dimmed or out
  // (then lit by the scene as its plain colour).
  glowLevel = vColor.a;
#endif
  color = mix(color, glowColor * selfLit, selfLitMask * glowLevel);
#endif
#ifdef FACADE
  // Windows and shop fronts (ADR-0044): dark glass keeps the street lights' highlights, lit
  // glass is self-lit; the lower floors catch the neon of the street in the district colour.
  float night = clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);
  float facadeGlow;
  vec4 glass = facadeGlass(vUV, vUV2, n, v, dist, night, facadeGlow);
  color = mix(color, glass.rgb + spec * 0.6 * (1.0 - facadeGlow), glass.a);
  if (abs(n.y) < 0.5) color += albedo * mix(vec3(1.0, 0.45, 0.75), rimTint.rgb, rimTint.a) * (1.0 - smoothstep(0.0, 9.0, vUV.y)) * 0.22 * night * (1.0 - glass.a);
#endif
  float fog = 1.0 - exp(-pow(dist * fogDensity, 2.0));
#ifdef FACADE
  fog *= 1.0 - 0.4 * facadeGlow;
#endif
#ifdef CITYKIT
  fog *= 1.0 - 0.35 * selfLitMask;
#endif
#if defined(DRESS_FLAGS) && defined(VERTEXCOLOR)
  color = mix(color, vColor.rgb * selfLit, litFlag);
  fog *= 1.0 - 0.35 * litFlag;
#endif
  color = mix(color, fogColor, clamp(fog, 0.0, 1.0));
#if defined(ALPHABLEND) && defined(TEXTURE)
  gl_FragColor = vec4(color, texel.a);
#else
  gl_FragColor = vec4(color, 1.0);
#endif
}
`;
/** Depth-only pass from the moon's orthographic camera. Same skinning path as the toon shader. */
const SHADOW_DEPTH_VERTEX = `
precision highp float;
attribute vec3 position;
#include<instancesDeclaration>
#include<bonesDeclaration>
#include<morphTargetsVertexGlobalDeclaration>
#include<morphTargetsVertexDeclaration>[0..maxSimultaneousMorphTargets]
uniform mat4 viewProjection;
varying float vDepth;

void main(void) {
  vec3 positionUpdated = position;
#include<morphTargetsVertexGlobal>
#include<morphTargetsVertex>[0..maxSimultaneousMorphTargets]
#include<instancesVertex>
#include<bonesVertex>
  gl_Position = viewProjection * finalWorld * vec4(positionUpdated, 1.0);
  vDepth = gl_Position.z / gl_Position.w * 0.5 + 0.5;
}
`;
const SHADOW_DEPTH_FRAGMENT = `
precision highp float;
varying float vDepth;

void main(void) {
  gl_FragColor = vec4(vDepth, 0.0, 0.0, 1.0);
}
`;
export { MAX_POINT_LIGHTS, SHADOW_DEPTH_FRAGMENT, SHADOW_DEPTH_VERTEX, TOON_FRAGMENT, TOON_VERTEX };
