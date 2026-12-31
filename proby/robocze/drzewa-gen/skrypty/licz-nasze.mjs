// ../../../../../../../home/user/SpinalTap/.claude/worktrees/drzewa/packages/engine/src/renderer/mesh-sink.ts
/** Vertex alpha flags of the dressing material (toon shader, DRESSING define). */
const DRESS_FLAG = {
	/** Ordinary painted surface. */
	solid: 1,
	/** Wet: puddles and the deck's asphalt catch the street lights like glass, as wet as the weather (ADR-0112). */
	wet: .5,
	/** Glass and water: a mirror whatever the weather (the metro's glass and screens, the map's water). */
	glass: .66,
	/**
	* A puddle's middle and its rim (both wet): as the street dries (ADR-0112) the vertex stage sinks
	* the rim under the ground faster than the middle, so the puddle shrinks to nothing (G-1047).
	*/
	puddleCore: .4,
	puddleRim: .3,
	/** Self-lit: neon tubes, road studs, vending machine fronts. */
	lit: 0
};
const hexColor = (hex, alpha = DRESS_FLAG.solid) => {
	const n = parseInt(hex.slice(1, 7), 16);
	return [
		(n >> 16 & 255) / 255,
		(n >> 8 & 255) / 255,
		(n & 255) / 255,
		alpha
	];
};
var MeshSink = class {
	positions;
	normals;
	colors;
	uvs;
	uvs2;
	/** The water field of the map city's ground (ADR-0084), baked after the plan; empty elsewhere. */
	uvs3;
	indices;
	/** Empty, or a copy of what `start` holds, to go on from: whole arrays at once, a fraction of an `append`'s time. */
	constructor(start) {
		this.positions = start?.positions.slice() ?? [];
		this.normals = start?.normals.slice() ?? [];
		this.colors = start?.colors.slice() ?? [];
		this.uvs = start?.uvs.slice() ?? [];
		this.uvs2 = start?.uvs2.slice() ?? [];
		this.uvs3 = start?.uvs3.slice() ?? [];
		this.indices = start?.indices.slice() ?? [];
	}
	get vertexCount() {
		return this.positions.length / 3;
	}
	get empty() {
		return this.indices.length === 0;
	}
	/** Another sink's vertices and faces after this one's (the parts of a plan put together, ADR-0115 C2). */
	append(other) {
		const base = this.vertexCount;
		for (const [to, from] of [
			[this.positions, other.positions],
			[this.normals, other.normals],
			[this.colors, other.colors],
			[this.uvs, other.uvs],
			[this.uvs2, other.uvs2],
			[this.uvs3, other.uvs3]
		]) for (const v of from) to.push(v);
		for (const i of other.indices) this.indices.push(base + i);
	}
	/**
	* A quad from four corners in order around it, facing `n`; the winding is fixed up from the
	* normal (Babylon's front faces wind clockwise seen from the front).
	*/
	quad(corners, n, color, uv = QUAD_UV, uv2 = [0, 0]) {
		const base = this.vertexCount;
		corners.forEach((p, k) => {
			this.positions.push(p.x, p.y, p.z);
			this.normals.push(n.x, n.y, n.z);
			this.colors.push(color[0], color[1], color[2], color[3]);
			const t = uv[k] ?? [0, 0];
			this.uvs.push(t[0], t[1]);
			this.uvs2.push(uv2[0], uv2[1]);
		});
		const [a, b, c] = corners;
		const e1 = {
			x: b.x - a.x,
			y: b.y - a.y,
			z: b.z - a.z
		};
		const e2 = {
			x: c.x - a.x,
			y: c.y - a.y,
			z: c.z - a.z
		};
		const cr = {
			x: e1.y * e2.z - e1.z * e2.y,
			y: e1.z * e2.x - e1.x * e2.z,
			z: e1.x * e2.y - e1.y * e2.x
		};
		if (cr.x * n.x + cr.y * n.y + cr.z * n.z > 0) this.indices.push(base, base + 2, base + 1, base, base + 3, base + 2);
		else this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
	}
	/**
	* A box centred at `c` with full sizes w (local x), h (y), d (local z), turned `rotY` about Y
	* and tilted `tilt` about its local z axis (awnings). `skip` leaves out faces nobody sees
	* (the bottom of things standing on the ground).
	*/
	box(c, w, h, d, color, opts = {}) {
		const cy = Math.cos(opts.rotY ?? 0);
		const sy = Math.sin(opts.rotY ?? 0);
		const ct = Math.cos(opts.tilt ?? 0);
		const st = Math.sin(opts.tilt ?? 0);
		const ax = {
			x: ct * cy,
			y: st,
			z: -ct * sy
		};
		const ay = {
			x: -st * cy,
			y: ct,
			z: st * sy
		};
		const az = {
			x: sy,
			y: 0,
			z: cy
		};
		const hw = w / 2;
		const hh = h / 2;
		const hd = d / 2;
		const p = (sx, sy2, sz) => ({
			x: c.x + ax.x * hw * sx + ay.x * hh * sy2 + az.x * hd * sz,
			y: c.y + ax.y * hw * sx + ay.y * hh * sy2 + az.y * hd * sz,
			z: c.z + ax.z * hw * sx + ay.z * hh * sy2 + az.z * hd * sz
		});
		const neg = (v) => ({
			x: -v.x,
			y: -v.y,
			z: -v.z
		});
		const uv2 = opts.uv2 ?? [0, 0];
		this.quad([
			p(1, -1, -1),
			p(1, 1, -1),
			p(1, 1, 1),
			p(1, -1, 1)
		], ax, color, QUAD_UV, uv2);
		this.quad([
			p(-1, -1, -1),
			p(-1, -1, 1),
			p(-1, 1, 1),
			p(-1, 1, -1)
		], neg(ax), color, QUAD_UV, uv2);
		this.quad([
			p(-1, 1, -1),
			p(-1, 1, 1),
			p(1, 1, 1),
			p(1, 1, -1)
		], ay, color, QUAD_UV, uv2);
		if (opts.bottom !== false) this.quad([
			p(-1, -1, -1),
			p(1, -1, -1),
			p(1, -1, 1),
			p(-1, -1, 1)
		], neg(ay), color, QUAD_UV, uv2);
		this.quad([
			p(-1, -1, 1),
			p(1, -1, 1),
			p(1, 1, 1),
			p(-1, 1, 1)
		], az, color, QUAD_UV, uv2);
		this.quad([
			p(-1, -1, -1),
			p(-1, 1, -1),
			p(1, 1, -1),
			p(1, -1, -1)
		], neg(az), color, QUAD_UV, uv2);
	}
	/** An upright n-sided prism (pipes, tanks, poles): centre of its base, radius, height. */
	prism(base, radius, h, sides, color, cap = true, topRadius = radius) {
		for (let i = 0; i < sides; i++) {
			const a0 = i / sides * Math.PI * 2;
			const a1 = (i + 1) / sides * Math.PI * 2;
			const am = (a0 + a1) / 2;
			const n = {
				x: Math.cos(am),
				y: 0,
				z: Math.sin(am)
			};
			const b0 = {
				x: base.x + Math.cos(a0) * radius,
				y: base.y,
				z: base.z + Math.sin(a0) * radius
			};
			const b1 = {
				x: base.x + Math.cos(a1) * radius,
				y: base.y,
				z: base.z + Math.sin(a1) * radius
			};
			const t0 = {
				x: base.x + Math.cos(a0) * topRadius,
				y: base.y + h,
				z: base.z + Math.sin(a0) * topRadius
			};
			const t1 = {
				x: base.x + Math.cos(a1) * topRadius,
				y: base.y + h,
				z: base.z + Math.sin(a1) * topRadius
			};
			this.quad([
				b0,
				b1,
				t1,
				t0
			], n, color);
			if (cap && topRadius > .001) this.quad([
				{
					x: base.x,
					y: base.y + h,
					z: base.z
				},
				t0,
				t1,
				{
					x: base.x,
					y: base.y + h,
					z: base.z
				}
			], {
				x: 0,
				y: 1,
				z: 0
			}, color);
		}
	}
	/** A flat ellipse lying on the ground (puddles, oil stains). */
	disc(c, rx, rz, sides, color) {
		for (let i = 0; i < sides; i++) {
			const a0 = i / sides * Math.PI * 2;
			const a1 = (i + 1) / sides * Math.PI * 2;
			const p0 = {
				x: c.x + Math.cos(a0) * rx,
				y: c.y,
				z: c.z + Math.sin(a0) * rz
			};
			const p1 = {
				x: c.x + Math.cos(a1) * rx,
				y: c.y,
				z: c.z + Math.sin(a1) * rz
			};
			this.quad([
				c,
				p0,
				p1,
				c
			], {
				x: 0,
				y: 1,
				z: 0
			}, color);
		}
	}
	/** A puddle: a flat disc, its middle and rim flagged apart so it dries from the rim in (G-1047). */
	puddle(c, rx, rz, sides, rgb) {
		for (let i = 0; i < sides; i++) {
			const base = this.vertexCount;
			const a0 = i / sides * Math.PI * 2;
			const a1 = (i + 1) / sides * Math.PI * 2;
			const p0 = {
				x: c.x + Math.cos(a0) * rx,
				y: c.y,
				z: c.z + Math.sin(a0) * rz
			};
			const p1 = {
				x: c.x + Math.cos(a1) * rx,
				y: c.y,
				z: c.z + Math.sin(a1) * rz
			};
			this.quad([
				c,
				p0,
				p1,
				c
			], {
				x: 0,
				y: 1,
				z: 0
			}, [
				rgb[0],
				rgb[1],
				rgb[2],
				DRESS_FLAG.puddleCore
			]);
			this.colors[(base + 1) * 4 + 3] = DRESS_FLAG.puddleRim;
			this.colors[(base + 2) * 4 + 3] = DRESS_FLAG.puddleRim;
		}
	}
	/** A sagging cable between two points as a chain of thin boxes. */
	cable(a, b, sag, color, thickness = .035) {
		const segments = 8;
		let prev = a;
		for (let i = 1; i <= segments; i++) {
			const t = i / segments;
			const p = {
				x: a.x + (b.x - a.x) * t,
				y: a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * sag,
				z: a.z + (b.z - a.z) * t
			};
			const mid = {
				x: (p.x + prev.x) / 2,
				y: (p.y + prev.y) / 2,
				z: (p.z + prev.z) / 2
			};
			const dx = p.x - prev.x;
			const dy = p.y - prev.y;
			const dz = p.z - prev.z;
			const flat = Math.hypot(dx, dz);
			this.box(mid, Math.hypot(flat, dy) + .01, thickness, thickness, color, {
				rotY: Math.atan2(-dz, dx),
				tilt: Math.atan2(dy, flat)
			});
			prev = p;
		}
	}
};
const QUAD_UV = [
	[0, 0],
	[1, 0],
	[1, 1],
	[0, 1]
];
// ../../../../../../../home/user/SpinalTap/.claude/worktrees/drzewa/packages/engine/src/renderer/mapcity/sink-ops.ts
const NO_UV = [0, 0];
/** Pushes one vertex, returns its index. */
const vertex = (sink, p, n, color, uv = NO_UV, uv2 = NO_UV) => {
	const i = sink.vertexCount;
	sink.positions.push(p.x, p.y, p.z);
	sink.normals.push(n.x, n.y, n.z);
	sink.colors.push(color[0], color[1], color[2], color[3]);
	sink.uvs.push(uv[0], uv[1]);
	sink.uvs2.push(uv2[0], uv2[1]);
	return i;
};
/** Indices of the triangle (a, b, c) wound to face along `n`. */
const face = (sink, a, b, c, n) => {
	const p = sink.positions;
	const ax = p[a * 3] ?? 0;
	const ay = p[a * 3 + 1] ?? 0;
	const az = p[a * 3 + 2] ?? 0;
	const e1x = (p[b * 3] ?? 0) - ax;
	const e1y = (p[b * 3 + 1] ?? 0) - ay;
	const e1z = (p[b * 3 + 2] ?? 0) - az;
	const e2x = (p[c * 3] ?? 0) - ax;
	const e2y = (p[c * 3 + 1] ?? 0) - ay;
	const e2z = (p[c * 3 + 2] ?? 0) - az;
	const cx = e1y * e2z - e1z * e2y;
	const cy = e1z * e2x - e1x * e2z;
	const cz = e1x * e2y - e1y * e2x;
	if (cx * n.x + cy * n.y + cz * n.z > 0) sink.indices.push(a, c, b);
	else sink.indices.push(a, b, c);
};
// ../../../../../../../home/user/SpinalTap/.claude/worktrees/drzewa/packages/engine/src/renderer/mapcity/prop-kit.ts
/**
* Small solids of the street furniture models (ADR-0047) on top of `MeshSink`, in a model's
* own frame: x right, y up, z front, the foot at the origin. Smooth blobs for crowns and
* flowers (no ink creases inside them), tubes between any two points for arms and hoops, rings.
*/
/** A painted colour and a self-lit one (vertex alpha flags of ADR-0027). */
const paint = (hex) => hexColor(hex, DRESS_FLAG.solid);
const glow = (hex) => hexColor(hex, DRESS_FLAG.lit);
const sub = (a, b) => ({
	x: a.x - b.x,
	y: a.y - b.y,
	z: a.z - b.z
});
const cross$1 = (a, b) => ({
	x: a.y * b.z - a.z * b.y,
	y: a.z * b.x - a.x * b.z,
	z: a.x * b.y - a.y * b.x
});
const norm = (a) => {
	const l = Math.hypot(a.x, a.y, a.z) || 1;
	return {
		x: a.x / l,
		y: a.y / l,
		z: a.z / l
	};
};
const v3 = (x, y, z) => ({
	x,
	y,
	z
});
/** An ellipsoid with smooth normals: `segs` around, `rings` from pole to pole. */
const blob = (sink, c, rx, ry, rz, color, segs = 7, rings = 4) => {
	const idx = [];
	for (let r = 0; r <= rings; r++) {
		const phi = r / rings * Math.PI;
		const row = [];
		for (let s = 0; s <= segs; s++) {
			const th = s / segs * Math.PI * 2;
			const n = {
				x: Math.sin(phi) * Math.cos(th),
				y: Math.cos(phi),
				z: Math.sin(phi) * Math.sin(th)
			};
			row.push(vertex(sink, {
				x: c.x + n.x * rx,
				y: c.y + n.y * ry,
				z: c.z + n.z * rz
			}, norm({
				x: n.x / rx,
				y: n.y / ry,
				z: n.z / rz
			}), color));
		}
		idx.push(row);
	}
	for (let r = 0; r < rings; r++) for (let s = 0; s < segs; s++) {
		const a = idx[r][s];
		const b = idx[r][s + 1];
		const d = idx[r + 1][s];
		const e = idx[r + 1][s + 1];
		const mid = norm(sub(v3(sink.positions[a * 3], sink.positions[a * 3 + 1], sink.positions[a * 3 + 2]), c));
		if (r > 0) face(sink, a, b, e, mid);
		if (r < rings - 1) face(sink, a, e, d, mid);
	}
};
/** A tube of `sides` from a to b, radius ra at a and rb at b, open ends. */
const tube = (sink, a, b, ra, color, sides = 6, rb = ra) => {
	const axis = norm(sub(b, a));
	const ref = Math.abs(axis.y) > .9 ? v3(1, 0, 0) : v3(0, 1, 0);
	const u = norm(cross$1(axis, ref));
	const w = cross$1(axis, u);
	const ring = (p, r) => Array.from({ length: sides }, (_, i) => {
		const t = i / sides * Math.PI * 2;
		const n = {
			x: u.x * Math.cos(t) + w.x * Math.sin(t),
			y: u.y * Math.cos(t) + w.y * Math.sin(t),
			z: u.z * Math.cos(t) + w.z * Math.sin(t)
		};
		return vertex(sink, {
			x: p.x + n.x * r,
			y: p.y + n.y * r,
			z: p.z + n.z * r
		}, n, color);
	});
	const ra0 = ring(a, ra);
	const rb0 = ring(b, rb);
	for (let i = 0; i < sides; i++) {
		const j = (i + 1) % sides;
		const t = (i + .5) / sides * Math.PI * 2;
		const n = {
			x: u.x * Math.cos(t) + w.x * Math.sin(t),
			y: u.y * Math.cos(t) + w.y * Math.sin(t),
			z: u.z * Math.cos(t) + w.z * Math.sin(t)
		};
		face(sink, ra0[i], ra0[j], rb0[j], n);
		face(sink, ra0[i], rb0[j], rb0[i], n);
	}
};
/** Tubes along a polyline (crooks, scrolls, hoops). */
const path = (sink, pts, r, color, sides = 5) => {
	for (let i = 0; i + 1 < pts.length; i++) tube(sink, pts[i], pts[i + 1], r, color, sides);
};
/** A horizontal ring (holo-rings, collars) of small boxes. */
const ring = (sink, c, radius, thick, color, segs = 12) => {
	const pts = Array.from({ length: segs + 1 }, (_, i) => {
		const t = i / segs * Math.PI * 2;
		return v3(c.x + Math.cos(t) * radius, c.y, c.z + Math.sin(t) * radius);
	});
	path(sink, pts, thick, color, 4);
};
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
// ../../../../../../../home/user/SpinalTap/.claude/worktrees/drzewa/packages/core/src/items/traits.ts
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
// ../../../../../../../home/user/SpinalTap/.claude/worktrees/drzewa/packages/core/src/state/flags.ts
const killedFlag = (tag) => `killed:${tag}`;
/**
* A target taken down without a kill that counts as neutralized (decision of 13.12): a contract's
* mark or M0's courier knocked out. Read with `dead:<key>` by whatever waits for the target; one
* held so is woken by nobody.
*/
const downFlag = (key) => `down:${key}`;
// ../../../../../../../home/user/SpinalTap/.claude/worktrees/drzewa/packages/core/src/quest/quest-graph.ts
const progressFlag = (event, stepId) => `${event}@${stepId}`;
// ../../../../../../../home/user/SpinalTap/.claude/worktrees/drzewa/packages/core/src/story/story.ts
/** Flag raised by the sim once the act-I ending is resolved; the last quest step waits on it. */
const ACT_ONE_ENDING_FLAG = "act1_ending";
/** Flag raised by the sim once the act-II ending is resolved. */
const ACT_TWO_ENDING_FLAG = "act2_ending";
/** Flag raised by the sim once the act-III ending is resolved. */
const ACT_THREE_ENDING_FLAG = "act3_ending";
/** Which ending was reached, as a flag (`ending:aya`), so quest steps and NPC presence can follow it. */
const endingFlag = (id) => `ending:${id}`;
const recalledFlag = (id) => `recalled:${id}`;
// ../../../../../../../home/user/SpinalTap/.claude/worktrees/drzewa/packages/core/src/quest/definitions.ts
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
// ../../../../../../../home/user/SpinalTap/.claude/worktrees/drzewa/packages/core/src/quest/side-quests.ts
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
// ../../../../../../../home/user/SpinalTap/.claude/worktrees/drzewa/packages/core/src/time/game-clock.ts
/** Minute of the day for an hour and minute, e.g. `hm(22, 30)` = 1350. */
const hm = (hour, minute = 0) => hour * 60 + minute;
hm(5), hm(7), hm(18), hm(20);
// ../../../../../../../home/user/SpinalTap/.claude/worktrees/drzewa/packages/core/src/contracts/contracts.ts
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
// ../../../../../../../home/user/SpinalTap/.claude/worktrees/drzewa/packages/core/src/items/loot.ts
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
// ../../../../../../../home/user/SpinalTap/.claude/worktrees/drzewa/packages/core/src/world/street-crimes.ts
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
// ../../../../../../../home/user/SpinalTap/.claude/worktrees/drzewa/packages/core/src/shop/ripperdoc.ts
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
// ../../../../../../../home/user/SpinalTap/.claude/worktrees/drzewa/packages/core/src/world/trees.ts
/**
* The species and size of a street tree (ADR-0047, G-422, G-423): pieces of kind `tree` whose
* variant holds both, so the importer that picks and sizes them, the renderer that draws them, the
* simulation's trunks and the glitch scan read one layout. A tree with no species in OSM takes one
* of the first `PLAIN_SPECIES` from its seed, in `variant % 3`; one tagged with a genus of its own
* (the oaks and the black poplar of Plac Litewski) takes it from the tags (`withTreeSpecies`).
*/
/** Species, as the renderer's tree models (`TREE_SHAPE`). */
const TREE_KIND = {
	lime: 0,
	maple: 1,
	chestnut: 2,
	oak: 3,
	poplar: 4
};
/** Top of each species' crown over the foot at size 1 (m): lime, maple, horse chestnut, oak, poplar. */
const TREE_TOP = [
	9.7,
	8.4,
	8.6,
	9.6,
	11.8
];
/** How far each species' crown reaches from the trunk at size 1, any way it is turned (m). */
const TREE_CROWN = [
	2.9,
	3.5,
	3.5,
	4.6,
	3.3
];
2 * {
	min: .7,
	max: 2.5,
	step: .01
}.step;
/** Tree species: the core's `TREE_KIND`, whose layout of the variant (`treeSpecies`) picks them. */
const TREE_SHAPE = TREE_KIND;
/** A tree model's species and style. */
const treeSpeciesOf = (shape) => shape % 5;
const treeStyleOf = (shape) => Math.floor(shape / 5);
const L = {
	/** The alphas of a leaf with no share and with all of it: paint to every other rule (over glass's 0.75, under a door's 0.85). */
	alpha: [.78, .84],
	/** How much of its own colour a leaf gives by night, with no share and with all of it. */
	own: [.035, .15],
	/** From which brightness of the leaf on it takes less of all this, and from which none (luma): a leaf in some lamp's light stays as it was, and the street keeps its shade. */
	held: [.04, .115],
	/** The lamps' light on the crown's edge, and from which turn from the eye to which (0 facing it, 1 edge on). */
	edge: {
		color: [
			.05,
			.037,
			.02
		],
		from: .6,
		to: .95
	}
};
const [A, B] = L.alpha;
/** The vertex alpha of a leaf with this share (0..1) of the light. */
const leafAlpha = (share) => A + (B - A) * Math.min(Math.max(share, 0), 1);
const f = (n) => Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(5)));
`${f(A - .005)}${f(B + .005)}${f(L.edge.from)}${f(L.edge.to)}${f(L.own[0])}${f(L.own[1])}${f(A)}${f(B - A)}${L.edge.color.map(f).join(", ")}${f(L.held[0])}${f(L.held[1])}`;
// ../../../../../../../home/user/SpinalTap/.claude/worktrees/drzewa/packages/engine/src/renderer/mapcity/tree-plan.ts
const BARK$1 = paint("#4a3a2f");
/** Half the length of a leaf card: some three times a real lime leaf, so the crown reads as a summer mass at the game's distances (§9). */
const LEAF = .22;
/** Leaves a cluster tries to place, and a cluster's radius. */
const PER_CLUSTER = 34;
const CLUSTER = .75;
const hash = (a, b, c, salt) => {
	const h = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719 + salt * 11.135) * 43758.5453;
	return h - Math.floor(h);
};
const add = (a, b, k = 1) => ({
	x: a.x + b.x * k,
	y: a.y + b.y * k,
	z: a.z + b.z * k
});
const cross = (a, b) => ({
	x: a.y * b.z - a.z * b.y,
	y: a.z * b.x - a.x * b.z,
	z: a.x * b.y - a.y * b.x
});
const shade = (c, k) => [
	Math.min(1, c[0] * k),
	Math.min(1, c[1] * k),
	Math.min(1, c[2] * k),
	c[3]
];
/** How deep inside a crown ellipsoid a point is: below 1 inside. */
const inside = (p, c) => Math.hypot((p.x - c[0]) / c[3], (p.y - c[1]) / c[4], (p.z - c[2]) / c[5]);
/** The crown the point is deepest in, and how deep. */
const deepest = (p, crowns) => crowns.reduce((best, c) => inside(p, c) < best.depth ? {
	crown: c,
	depth: inside(p, c)
} : best, {
	crown: crowns[0],
	depth: Infinity
});
/** Distance along `dir` from `from` to the main crown's envelope (the first ellipsoid). */
const toEnvelope = (from, dir, c) => {
	const o = {
		x: (from.x - c[0]) / c[3],
		y: (from.y - c[1]) / c[4],
		z: (from.z - c[2]) / c[5]
	};
	const d = {
		x: dir.x / c[3],
		y: dir.y / c[4],
		z: dir.z / c[5]
	};
	const a = d.x * d.x + d.y * d.y + d.z * d.z;
	const b = 2 * (o.x * d.x + o.y * d.y + o.z * d.z);
	const k = o.x * o.x + o.y * o.y + o.z * o.z - 1;
	const disc = b * b - 4 * a * k;
	return disc <= 0 ? 1 : Math.max(.5, (-b + Math.sqrt(disc)) / (2 * a));
};
/** A branch from `a` along `dir` of `len`, bending up a little, radius `r0` to `r1`; returns its tip. */
const branch = (sink, a, dir, len, r0, r1, sides) => {
	const mid = add(add(a, dir, len * .5), v3(0, len * .06, 0));
	const tip = add(add(a, dir, len), v3(0, len * .1, 0));
	tube(sink, a, mid, r0, BARK$1, sides, (r0 + r1) / 2);
	tube(sink, mid, tip, (r0 + r1) / 2, BARK$1, sides, r1);
	return tip;
};
/** The trunk, the scaffold limbs and two branches off each at two points: the tips the leaves gather on. */
const skeleton = (sink, form, crowns, shape) => {
	const lean = v3((hash(shape, 1, 0, 1) - .5) * .3, 0, (hash(shape, 2, 0, 1) - .5) * .3);
	const top = v3(lean.x, form.h, lean.z);
	tube(sink, v3(0, -.3, 0), v3(lean.x * .5, form.h * .55, lean.z * .5), form.r, BARK$1, 8, form.r * .9);
	tube(sink, v3(lean.x * .5, form.h * .55, lean.z * .5), top, form.r * .9, BARK$1, 8, form.r * .72);
	const tips = [];
	for (let i = 0; i < form.limbs; i++) {
		const turn = i * 2.39996 + hash(shape, i, 3, 2) * .6;
		const rise = (form.rise[0] + (form.rise[1] - form.rise[0]) * hash(shape, i, 4, 3)) * Math.PI / 180;
		const dir = norm(v3(Math.cos(turn) * Math.cos(rise), Math.sin(rise), Math.sin(turn) * Math.cos(rise)));
		const from = v3(top.x, form.h - .7 + .8 * hash(shape, i, 5, 4), top.z);
		const len = toEnvelope(from, dir, crowns[0]) * .72;
		const tip = branch(sink, from, dir, len, form.r * .5, form.r * .16, 6);
		tips.push(tip);
		for (const at of [.5, .8]) {
			const base = add(from, dir, len * at);
			for (const side of [-1, 1]) {
				const swing = side * (.55 + .35 * hash(shape, i, at * 10, side + 6));
				const d = norm(v3(Math.cos(turn + swing), Math.sin(rise) + .25, Math.sin(turn + swing)));
				tips.push(branch(sink, base, d, len * (.55 - .25 * at), form.r * .14, .025, 4));
			}
		}
	}
	return tips;
};
/**
* Points spread through the crown ellipsoids (a Fibonacci sphere per ellipsoid), to fill it between
* the tips: most in the outer shell, where a summer crown has its leaves, some deep inside, so it
* does not read hollow from under it.
*/
const fill = (crowns) => crowns.flatMap((c, ci) => {
	const n = Math.max(8, Math.round(c[3] * c[4] * c[5] * 2.2));
	return Array.from({ length: n }, (_, k) => {
		const y = 1 - 2 * (k + .5) / n;
		const r = Math.sqrt(1 - y * y);
		const t = k * 2.39996 + ci;
		const shell = k % 4 === 0 ? .2 + .3 * hash(ci, k, 7, 8) : .55 + .35 * hash(ci, k, 7, 8);
		return v3(c[0] + Math.cos(t) * r * c[3] * shell, c[1] + y * c[4] * shell, c[2] + Math.sin(t) * r * c[5] * shell);
	});
});
/** One leaf card at `p`, facing about `out` (the crown's envelope there), tip along the tangent the hash turns. */
const leaf = (sink, p, out, size, colour) => {
	const face = norm(add(out, v3(hash(p.x, p.y, p.z, 9) - .5, hash(p.x, p.y, p.z, 10) - .3, hash(p.x, p.y, p.z, 11) - .5), .9));
	const ref = Math.abs(face.y) > .9 ? v3(1, 0, 0) : v3(0, 1, 0);
	const u0 = norm(cross(face, ref));
	const w0 = cross(face, u0);
	const a = hash(p.z, p.x, p.y, 12) * Math.PI * 2;
	const u = add(v3(u0.x * Math.cos(a), u0.y * Math.cos(a), u0.z * Math.cos(a)), w0, Math.sin(a));
	const w = cross(face, u);
	const at = (s, t) => add(add(p, u, s * size), w, t * size);
	sink.quad([
		at(-.6, 0),
		at(.15, .55),
		at(1, 0),
		at(.15, -.55)
	], out, colour);
};
const FULL_LEAVES = {
	perCluster: PER_CLUSTER,
	leaf: LEAF
};
/** The full look's own trees by the clinic (`LEAFY_STYLE`): a quarter more leaves, a third longer, for against the lit fronts one saw through the crown. */
const THICK_LEAVES = {
	perCluster: Math.round(PER_CLUSTER * 1.25),
	leaf: LEAF * 1.35,
	lit: true
};
/** The same trees on a phone: not half the leaves, half again as long. At twice the length the crown's top was loose scraps. */
const PHONE_LEAVES = {
	perCluster: 17,
	leaf: LEAF * 1.5,
	lit: true
};
/** A quarter of the leaves, twice the size: some 30% of a leafy tree's triangles. */
const MID_LEAVES = {
	perCluster: Math.round(PER_CLUSTER / 4),
	leaf: LEAF * 2
};
/** The leaves: a cluster on every tip and on every fill point, each leaf kept inside the crown. */
const foliage = (sink, crowns, centres, density) => {
	const base = crowns.map((c) => paint(c[6]));
	centres.forEach((c, ci) => {
		for (let k = 0; k < density.perCluster; k++) {
			const d = norm(v3(hash(ci, k, 1, 13) - .5, hash(ci, k, 2, 14) - .5, hash(ci, k, 3, 15) - .5));
			const p = add(c, d, CLUSTER * Math.cbrt(hash(ci, k, 4, 16)));
			const { crown, depth } = deepest(p, crowns);
			if (depth > .97) continue;
			const out = norm(v3((p.x - crown[0]) / crown[3], (p.y - crown[1]) / crown[4] + .15, (p.z - crown[2]) / crown[5]));
			const light = (.72 + .3 * depth) * (out.y > .5 ? 1.12 : 1);
			const [r, g, b, solid] = shade(base[crowns.indexOf(crown)], light);
			leaf(sink, p, out, density.leaf * (.8 + .45 * hash(ci, k, 5, 17)), [
				r,
				g,
				b,
				density.lit ? leafAlpha(.5 * depth + .5 * hash(ci, k, 6, 18)) : solid
			]);
		}
	});
};
/** Fits the crown (everything from `start` on) to the species' top and reach (G-422): the importer sizes and clears by them. */
const fit = (sink, start, shape, h) => {
	const p = sink.positions;
	let top = -Infinity;
	let reach = 0;
	for (let i = start * 3; i < p.length; i += 3) {
		top = Math.max(top, p[i + 1]);
		reach = Math.max(reach, Math.hypot(p[i], p[i + 2]));
	}
	const sy = ((TREE_TOP[shape] ?? TREE_TOP[0]) - h) / (top - h);
	const sr = ((TREE_CROWN[shape] ?? TREE_CROWN[0]) - .1) / reach;
	for (let i = start * 3; i < p.length; i += 3) {
		p[i] = p[i] * sr;
		p[i + 1] = h + (p[i + 1] - h) * sy;
		p[i + 2] = p[i + 2] * sr;
	}
};
/** A whole tree of `shape` into `sink`: trunk, limbs, branches and leaves, fitted to the species' size. */
const leafyTree = (sink, form, crowns, shape, density = FULL_LEAVES) => {
	const start = sink.vertexCount;
	const tips = skeleton(sink, form, crowns, shape);
	foliage(sink, crowns, [...tips, ...fill(crowns)], density);
	fit(sink, start, shape, form.h);
};
// ../../../../../../../home/user/SpinalTap/.claude/worktrees/drzewa/packages/engine/src/renderer/mapcity/prop-green.ts
/**
* Greenery of the street furniture (ADR-0047): five tree silhouettes of the centre's lime
* trees, maples and horse chestnuts and of the oaks and poplars OSM names (G-423; low-poly crowns
* with smooth normals, so the ink draws only their outline), shrubs, the deptak's planters and the
* double flower baskets on the lamps.
*/
const BARK = paint("#4a3a2f");
const SENSOR = glow("#3ce0ff");
/** Crowns as (x, y, z, rx, ry, rz, colour) per species. */
const CROWNS = {
	[TREE_SHAPE.lime]: [
		[
			0,
			6.3,
			0,
			2.3,
			3.3,
			2.3,
			"#3f6b39"
		],
		[
			1.3,
			7.1,
			.6,
			1.4,
			1.8,
			1.4,
			"#4a7a41"
		],
		[
			-1.2,
			5.6,
			-.7,
			1.5,
			1.7,
			1.5,
			"#457338"
		],
		[
			.3,
			8.7,
			-.3,
			1.1,
			1,
			1.1,
			"#4f8044"
		]
	],
	[TREE_SHAPE.maple]: [
		[
			0,
			5.4,
			0,
			2.9,
			2.4,
			2.9,
			"#4f7e3c"
		],
		[
			1.7,
			6.1,
			.5,
			1.7,
			1.6,
			1.7,
			"#5a8a43"
		],
		[
			-1.5,
			6,
			-.6,
			1.8,
			1.6,
			1.8,
			"#47753a"
		],
		[
			.2,
			7,
			-.2,
			1.7,
			1.4,
			1.7,
			"#568541"
		]
	],
	[TREE_SHAPE.chestnut]: [
		[
			0,
			5.5,
			0,
			3.4,
			2.5,
			3.3,
			"#365f33"
		],
		[
			0,
			6.9,
			0,
			2.3,
			1.7,
			2.3,
			"#3e6a38"
		],
		[
			1.9,
			5,
			.9,
			1.4,
			1.2,
			1.4,
			"#33592f"
		]
	],
	[TREE_SHAPE.oak]: [
		[
			0,
			6.2,
			0,
			3.9,
			2.4,
			3.7,
			"#3a5f32"
		],
		[
			2.7,
			5.6,
			.8,
			1.8,
			1.5,
			1.8,
			"#43693a"
		],
		[
			-2.6,
			5.8,
			-.9,
			1.9,
			1.5,
			1.8,
			"#365a30"
		],
		[
			.5,
			5.4,
			-2.7,
			1.7,
			1.4,
			1.7,
			"#3f6436"
		],
		[
			-.6,
			5.5,
			2.6,
			1.7,
			1.3,
			1.7,
			"#466c3b"
		],
		[
			-.2,
			8.3,
			.3,
			2.3,
			1.3,
			2.2,
			"#4a723e"
		]
	],
	[TREE_SHAPE.poplar]: [
		[
			0,
			7,
			0,
			2.6,
			3.4,
			2.5,
			"#5b7f45"
		],
		[
			1.6,
			8.4,
			.5,
			1.6,
			2.1,
			1.5,
			"#6a8d50"
		],
		[
			-1.5,
			6.3,
			-.6,
			1.6,
			1.9,
			1.6,
			"#557a40"
		],
		[
			.4,
			6,
			1.6,
			1.4,
			1.6,
			1.4,
			"#62874a"
		],
		[
			-.2,
			10.3,
			-.1,
			1.3,
			1.5,
			1.3,
			"#6f9455"
		]
	]
};
const TRUNK = {
	[TREE_SHAPE.lime]: {
		h: 3.6,
		r: .26,
		far: .3
	},
	[TREE_SHAPE.maple]: {
		h: 3.3,
		r: .26,
		far: .3
	},
	[TREE_SHAPE.chestnut]: {
		h: 3.1,
		r: .26,
		far: .3
	},
	[TREE_SHAPE.oak]: {
		h: 2.8,
		r: .42,
		far: .5
	},
	[TREE_SHAPE.poplar]: {
		h: 3.4,
		r: .45,
		far: .52
	}
};
const trunkOf = (shape) => TRUNK[shape] ?? TRUNK[TREE_SHAPE.lime];
/** How many scaffold limbs a species has and how steep they rise (degrees): a lime's and a maple's oval, the chestnut's dome, the oak's spread, the poplar's climb. */
const LIMBS = {
	[TREE_SHAPE.lime]: {
		limbs: 5,
		rise: [40, 62]
	},
	[TREE_SHAPE.maple]: {
		limbs: 5,
		rise: [32, 55]
	},
	[TREE_SHAPE.chestnut]: {
		limbs: 6,
		rise: [28, 50]
	},
	[TREE_SHAPE.oak]: {
		limbs: 6,
		rise: [18, 40]
	},
	[TREE_SHAPE.poplar]: {
		limbs: 5,
		rise: [55, 75]
	}
};
/**
* A near tree of model `shape` (`species + TREE_SPECIES * style`, `treeStyleAt`): in comic realism
* (`tree-plan.ts`, the user's decision of 20.11; trunk, limbs, branches and a crown of leaf clusters
* within the species' crown ellipsoids), or the game's original one, mixed in for its look.
*/
const tree = (shape, density = FULL_LEAVES) => {
	const species = treeSpeciesOf(shape);
	const sink = treeStyleOf(shape) === 1 ? classicTree(species) : new MeshSink();
	if (treeStyleOf(shape) !== 1) {
		const { h, r } = trunkOf(species);
		leafyTree(sink, {
			h,
			r,
			...LIMBS[species] ?? LIMBS[TREE_SHAPE.lime]
		}, CROWNS[species] ?? CROWNS[0], species, density);
	}
	if (species === TREE_SHAPE.maple) ring(sink, v3(0, 1.35, 0), .25, .025, SENSOR, 10);
	return sink;
};
const TWO_LIMBS = [[
	.4,
	.8,
	1.1,
	.3,
	.09
], [
	.6,
	-.7,
	.9,
	-.4,
	.08
]];
/** The original tree's limbs: a short oak bole branching into four, the poplar into three, the rest into two. */
const CLASSIC_LIMBS = {
	[TREE_SHAPE.oak]: [
		[
			.3,
			2,
			1.4,
			.6,
			.16
		],
		[
			.5,
			-1.9,
			1.2,
			-.7,
			.15
		],
		[
			.2,
			.5,
			1.6,
			-1.8,
			.14
		],
		[
			.4,
			-.4,
			1.5,
			1.7,
			.13
		]
	],
	[TREE_SHAPE.poplar]: [
		[
			.4,
			1,
			1.6,
			.3,
			.15
		],
		[
			.6,
			-.9,
			1.4,
			-.5,
			.14
		],
		[
			.3,
			.2,
			2,
			-.9,
			.12
		]
	]
};
/**
* The game's original tree, kept in the mix for its look (the user, 20.11): a trunk, two to four
* limbs and a crown of smooth low-poly blobs, so the ink draws only its outline (ADR-0047).
*/
const classicTree = (species) => {
	const sink = new MeshSink();
	const { h, r } = trunkOf(species);
	sink.prism(v3(0, -.3, 0), r, h + .3, 7, BARK, false, .15);
	for (const [dy, x, up, z, lr] of CLASSIC_LIMBS[species] ?? TWO_LIMBS) tube(sink, v3(0, h - dy, 0), v3(x, h + up, z), lr, BARK, 5, .05);
	for (const [x, y, z, rx, ry, rz, c] of CROWNS[species] ?? CROWNS[0]) blob(sink, v3(x, y, z), rx, ry, rz, paint(c), 8, 5);
	return sink;
};
// licz-nasze.mts
for (const [n, d] of [
	["pełne", void 0],
	["gęste", THICK_LEAVES],
	["telefon", PHONE_LEAVES],
	["dalej", MID_LEAVES]
]) for (const s of [0, 1]) {
	const m = tree(s, d);
	console.log(n, s === 0 ? "lipa" : "klon", "wierzch", m.vertexCount, "trójkąty", (m.indices ?? m.idx ?? []).length / 3, Object.keys(m).join(","));
}
export {};
