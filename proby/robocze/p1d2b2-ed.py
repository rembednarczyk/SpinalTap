import re,sys
def ed(p,*rs):
    s=open(p).read()
    for a,b in rs:
        assert s.count(a)==1,(p,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w').write(s)
ed('npr/neon-field.ts',
("  readonly n?: readonly [number, number, number];\n}","  readonly n?: readonly [number, number, number];\n  /** A shop front or a street lamp; every other is a neon (`NEON_FIELD.share`). */\n  readonly by?: \"shop\" | \"lamp\";\n}"),
("  jump: 48,\n} as const;","""  jump: 48,
  /**
   * How much of what it gives the walls a neon, a shop front and a street lamp give the street and the mist: there the signs
   * tell, as in the vision. `pale`: so much of a lamp's amber goes over to `white` on the street.
   */
  share: { neon: { street: 1.9, air: 1.8 }, shop: { street: 0.55, air: 1 }, lamp: { street: 0.35, air: 0.6 } },
  pale: 0.75,
  white: [0.62, 0.54, 0.86],
  /** Over the street the light on it is taken (m). */
  over: 0.42,
} as const;"""),
("  readonly sources: readonly NeonSource[];\n  next: number;","  readonly sources: readonly NeonSource[];\n  /** The street's height, cell by cell. */\n  readonly street: Float32Array;\n  next: number;"),
("  /** The foot of the window (world y). */","  /** The light on the street under the window, four bytes to a cell, x first, then z: one reading of it is all a pixel of the street takes. */\n  readonly street: Uint8Array;\n  /** The foot of the window (world y). */"),
("  private readonly sum: Float32Array;\n","  private readonly sum: Float32Array;\n  private readonly sumStreet: Float32Array;\n  private readonly sumAir: Float32Array;\n"),
("    private readonly put: (cx: number, cz: number) => void = () => undefined,\n","    private readonly put: (cx: number, cz: number) => void = () => undefined,\n    /** The street's height at a place; null where none is known. */\n    private readonly heightAt: (x: number, z: number) => number | null = () => null,\n"),
("    this.sum = new Float32Array(4 * this.side * this.high * this.side);\n","""    this.street = new Uint8Array(4 * this.cells * this.cells);
    this.sum = new Float32Array(4 * this.side * this.high * this.side);
    this.sumStreet = new Float32Array(4 * this.side * this.side);
    this.sumAir = new Float32Array(4 * (F.block / F.mist) ** 2 * (F.tall / F.mist));
"""),
("    this.sum.fill(0);\n    return { slot: this.slots[at]!, at, bx, bz, floor: this.floor, sources, next: 0 };","""    for (const s of [this.sum, this.sumStreet, this.sumAir]) s.fill(0);
    const { side, step } = this;
    const street = Float32Array.from({ length: side * side }, (_, o) => (this.heightAt(bx * F.block + ((o % side) + 0.5) * step, bz * F.block + (Math.floor(o / side) + 0.5) * step) ?? this.floor + F.under) + F.over);
    return { slot: this.slots[at]!, at, bx, bz, floor: this.floor, sources, street, next: 0 };"""),
("    const { step, side, high, sum, way } = this;\n","    const { step, side, high, sum, sumAir, way } = this;\n"),
("    const [r, g, b] = s.color;\n","""    const [r, g, b] = s.color;
    const air = F.share[s.by ?? "neon"].air;
    const per = F.mist / step;
    const [across, up] = [side / per, high / per];
"""),
("""      this.wayFrom(x, z, s, flat);
      for (let j = j0; j <= j1; j++) {
        const y = job.floor + (j + 0.5) * step;
        const dy = s.y - y;
        const d = Math.hypot(flat, dy);
        let f = neonFalloff(d, s.reach) * s.power;
        if (f <= 0) continue;
        if (s.n) f *= Math.max(0.12, 0.5 - (0.5 * (s.n[0] * dx + s.n[1] * dy + s.n[2] * dz)) / (d + 0.3));
        let shut = false;
        for (let q = 0; q < way.length && !shut; q += 2) shut = y + dy * way[q]! < way[q + 1]!;
        if (shut) continue;
""","""      this.wayFrom(x, z, s, flat);
      this.onStreet(job, s, k * side + i, dx, dz, flat);
      const column = (Math.floor(k / per) * across + Math.floor(i / per)) * up;
      for (let j = j0; j <= j1; j++) {
        const f = this.through(s, dx, s.y - job.floor - (j + 0.5) * step, dz, flat, way);
        if (f <= 0) continue;
"""),
("        sum[o + 3]! += f;\n      }\n    }\n  }\n","""        sum[o + 3]! += f;
        const a = (column + Math.floor(j / per)) * 4;
        const w = Math.min(F.most, f * air);
        sumAir[a]! += r * w;
        sumAir[a + 1]! += g * w;
        sumAir[a + 2]! += b * w;
        sumAir[a + 3]! += w;
      }
    }
  }

  /** What of a source comes to a place: (dx, dy, dz) the way to it, `flat` its length over the ground, `way` the roofs over it; 0 behind them. */
  private through(s: NeonSource, dx: number, dy: number, dz: number, flat: number, way: readonly number[]): number {
    const d = Math.hypot(flat, dy);
    let f = neonFalloff(d, s.reach) * s.power;
    if (f <= 0) return 0;
    if (s.n) f *= Math.max(0.12, 0.5 - (0.5 * (s.n[0] * dx + s.n[1] * dy + s.n[2] * dz)) / (d + 0.3));
    for (let q = 0; q < way.length; q += 2) if (s.y - dy * (1 - way[q]!) < way[q + 1]!) return 0;
    return f;
  }

  /** A source's light on the street under a column of cells. */
  private onStreet(job: Job, s: NeonSource, o: number, dx: number, dz: number, flat: number): void {
    const f = this.through(s, dx, s.y - job.street[o]!, dz, flat, this.way) * F.share[s.by ?? "neon"].street;
    if (f <= 0) return;
    const pale = s.by === "lamp" ? F.pale : 0;
    for (const c of [0, 1, 2] as const) this.sumStreet[4 * o + c]! += (s.color[c] + (F.white[c] - s.color[c]) * pale) * f;
    this.sumStreet[4 * o + 3]! += f;
  }
"""),
("    this.thin(job, cx, cz);\n","""    for (let k = 0; k < side; k++) for (let i = 0; i < 4 * side; i++) this.street[4 * ((cz + k) * cells + cx) + i] = Math.round(255 * Math.sqrt(Math.min(1, this.sumStreet[4 * k * side + i]! / F.most)));
    this.thin(job, cx, cz);
"""),
("""    const { side, high, sum, mist } = this;
""","""    const { side, sumAir, mist } = this;
"""),
("""      for (let c = 0; c < 4; c++) {
        let mean = 0;
        for (let q = 0; q < per ** 3; q++) mean += Math.min(F.most, sum[(((k * per + (q % per)) * side + i * per + (Math.floor(q / per) % per)) * high + j * per + Math.floor(q / per ** 2)) * 4 + c]!);
        mist[to + c] = Math.round(255 * Math.sqrt(Math.min(1, (thick * mean) / per ** 3 / F.most)));
      }
""","""      const from = 4 * ((k * (side / per) + i) * up + j);
      for (let c = 0; c < 4; c++) mist[to + c] = Math.round(255 * Math.sqrt(Math.min(1, (thick * sumAir[from + c]!) / per ** 3 / F.most)));
"""),
)
ed('renderer/mapcity/neon-sources.ts',
("reach: S.reach, n: [w.nx, 0, w.nz] as const };","reach: S.reach, n: [w.nx, 0, w.nz] as const, by: \"shop\" as const };"),
("power: P.lamp.power, reach: P.lamp.reach }));","power: P.lamp.power, reach: P.lamp.reach, by: \"lamp\" }));"))
ed('renderer/mapcity/map-city.ts',("    deps.materials.neon.solids = (...box) => this.entries.solidsIn(...box);\n","    deps.materials.neon.solids = (...box) => this.entries.solidsIn(...box);\n    deps.materials.neon.heightAt = (x, z) => this.entries.heightAt(x, z);\n"))
