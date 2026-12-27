def ed(p,*rs):
    s=open(p).read()
    for a,b in rs:
        assert s.count(a)==1,(p,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w').write(s)
ed('npr/toon-neon.ts',
('import { Constants, RawTexture3D,','import { Constants, RawTexture, RawTexture3D,'),
('import { NEON_AIR, NEON_AIR_LOOK, NEON_AIR_SAMPLER } from "./neon-air";','import { NEON_AIR, NEON_AIR_LOOK, NEON_AIR_SAMPLER, NEON_STREET_SAMPLER } from "./neon-air";'),
("/** What of the graphics card writes a block of a 3D texture, which Babylon only takes whole (the tools' types know no WebGL). */\ninterface Card {\n","/** What of the graphics card writes a block of a texture, which Babylon only takes whole (the tools' types know no WebGL). */\ninterface Card {\n  readonly TEXTURE_2D: number;\n"),
("  texSubImage3D(","  texSubImage2D(target: number, level: number, x: number, y: number, width: number, height: number, format: number, type: number, data: Uint8Array, offset: number): void;\n  texSubImage3D("),
("const RISE = 0.4;\n","const RISE = 0.4;\n\n/** How much more of a frame the light has until it is up: after a jump the street would stay grey for two seconds. */\nconst HURRY = 2.5;\n"),
("  private mist: RawTexture3D | null = null;\n","  private mist: RawTexture3D | null = null;\n  private street: RawTexture | null = null;\n"),
("=> readonly NeonSolid[] = () => [];\n","=> readonly NeonSolid[] = () => [];\n  /** The street's height at a place of it, null where none is known. */\n  heightAt: (x: number, z: number) => number | null = () => null;\n"),
("(x, z) => this.upload(x, z)) : null;","(x, z) => this.upload(x, z), (x, z) => this.heightAt(x, z)) : null;"),
("""      if (gl) m.setTexture(NEON_SAMPLER, (this.texture ??= this.made("neon-field", field.data, field.cells, field.high)));
""","""      if (gl && m.options.samplers.includes(NEON_SAMPLER)) m.setTexture(NEON_SAMPLER, (this.texture ??= this.made("neon-field", field.data, field.cells, field.high)));
      if (gl && m.options.samplers.includes(NEON_STREET_SAMPLER)) m.setTexture(NEON_STREET_SAMPLER, (this.street ??= this.flat("neon-street", field.street, field.cells)));
"""),
("    const end = now() + slice;","    const end = now() + slice * (at.w < 1 ? HURRY : 1);"),
("  /** One block of the grid and of its mean to the card:","""  private flat(name: string, data: Uint8Array, cells: number): RawTexture {
    const t = new RawTexture(data, cells, cells, Constants.TEXTUREFORMAT_RGBA, this.scene, false, false, Constants.TEXTURE_BILINEAR_SAMPLINGMODE);
    t.name = name;
    t.wrapU = t.wrapV = Constants.TEXTURE_WRAP_ADDRESSMODE;
    return t;
  }

  /** One block of the grid, of its mean and of the street under it to the card:"""),
("cx / per, cz / per);\n  }","""cx / per, cz / per);
    this.sendFlat(this.street, field.street, field.cells, field.side, cx, cz);
  }

  private sendFlat(texture: RawTexture | null, data: Uint8Array, cells: number, side: number, cx: number, cz: number): void {
    this.bound(texture?.getInternalTexture(), (gl) => gl.TEXTURE_2D, cells, 0, (gl) => gl.texSubImage2D(gl.TEXTURE_2D, 0, cx, cz, side, side, gl.RGBA, gl.UNSIGNED_BYTE, data, 4 * (cz * cells + cx)));
  }"""),
)
s=open('npr/toon-neon.ts').read()
i=s.index("    const held = texture?.getInternalTexture();")
s=s[:i]+"""    this.bound(texture?.getInternalTexture(), (gl) => gl.TEXTURE_3D, cells, high, (gl) => gl.texSubImage3D(gl.TEXTURE_3D, 0, cx, 0, cz, side, high, side, gl.RGBA, gl.UNSIGNED_BYTE, data, 4 * (cz * high * cells + cx)));
  }

  /** Writes to a texture on the card out of an array so many cells wide and high, and leaves the card's settings as they were. */
  private bound(held: unknown, target: (gl: Card) => number, cells: number, high: number, write: (gl: Card) => void): void {
    const engine = this.scene.getEngine() as unknown as { _bindTextureDirectly(target: number, t: unknown, update?: boolean, force?: boolean): boolean; _unpackFlipY(flip: boolean): void };
    const { gl } = this;
    if (!held || !gl) return;
    engine._bindTextureDirectly(target(gl), held, true);
    engine._unpackFlipY(false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, cells);
    gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, high);
    write(gl);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, 0);
    engine._bindTextureDirectly(target(gl), null);
  }
}
"""
open('npr/toon-neon.ts','w').write(s)
ed('npr/toon-material-factory.ts',
('import { NEON_AIR, NEON_AIR_SAMPLER } from "./neon-air";','import { NEON_AIR, NEON_AIR_SAMPLER, NEON_STREET_SAMPLER } from "./neon-air";'),
("...(look.neons && p.city ? [NEON_SAMPLER] : [])","...(look.neons && p.city ? [p.city === \"facade\" ? NEON_SAMPLER : NEON_STREET_SAMPLER] : [])"))
ed('npr/neon-air.ts',
('export const NEON_AIR_SAMPLER = "neonMist";\n','export const NEON_AIR_SAMPLER = "neonMist";\n/** The light on the street from above (`NeonField.street`). */\nexport const NEON_STREET_SAMPLER = "neonOnStreet";\n'),
("how much clearer its hues are than the mix in the air, how much of a street lamp's amber goes over to the vision's pale light and how much of it is left (it has a pool of its own), how dark it lies between the lights,","how much clearer its hues are than the mix, how dark it lies between the lights and how much of that goes over to the night's `violet`,"),
("clear: 1.25, warm: 0.55, amber: 0.6, dark: 0.45,","clear: 1.4, dark: 0.45, violet: \"#2e2550\", night: 0.75,"),
("""  float amber = smoothstep(1.0, 2.0, l.g / max(l.b, 0.0001)) * smoothstep(0.9, 1.3, l.r / max(l.g, 0.0001));
  hue = mix(hue, ${vec3s(NEON_LOOK.white)} * 0.8, ${f(A.street.warm)} * amber) * mix(1.0, ${f(A.street.amber)}, amber);
""",""),
("  vec3 lit = pow(max(color, 0.0) * mix(1.0, ${f(A.street.dark)}, known), vec3(${f(FILM.gamma)})) +","  vec3 dark = mix(color, ${hueOf(A.street.violet)} * dot(color, ${vec3s(SEEN)}), ${f(A.street.night)} * known);\n  vec3 lit = pow(max(dark, 0.0) * mix(1.0, ${f(A.street.dark)}, known), vec3(${f(FILM.gamma)})) +"),
("/** The street's colour with the neons' light \\`l\\` on it","uniform sampler2D ${NEON_STREET_SAMPLER};\n/** The light on the street at a place of it, linear. */\nvec4 neonOnGround(vec2 at) {\n  vec4 l = texture2D(${NEON_STREET_SAMPLER}, at * ${f(1 / F.size)});\n  return l * l * ${f(F.most)};\n}\n\n/** The street's colour with the neons' light \\`l\\` on it") ,
("neonAround(vWorldPos + n * ${f(NEON_LOOK.off)})","neonOnGround(vWorldPos.xz)"),
)

ed('npr/neon-look.ts',("const hueOf = (hex","export const hueOf = (hex"))
ed('npr/neon-air.ts',('import { NEON_LOOK } from "./neon-look";','import { NEON_LOOK, hueOf } from "./neon-look";'))
