def ed(p,subs):
    s=open(p).read()
    for a,b in subs:
        assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w').write(s)
ed('packages/engine/src/npr/ink-reach.ts',[('far += step(1.0, vec4','far += far * step(1.0, vec4'),
("  vec4 far = step(1.0, vec4(right.x","  // Only a whole one counts: a card's filter lets a trace of the next tile into the middle of one that is not flat.\n  vec4 far = step(1.0, vec4(right.x")])
ed('packages/engine/test/ink-reach.test.ts',[
("/** Pass 2 over them. */\nconst reachOf = (p: Picture, limits: Limits = {}) => {","/** Pass 2 over them, by a card whose filter is off by a part of a tile. */\nconst reachOf = (p: Picture, limits: Limits = {}, off = 0) => {"),
("  textures = { textureSampler: sampler(tw, th, (x, y) => tiles[y * tw + x]!, true) };\n","  const filtered = sampler(tw, th, (x, y) => tiles[y * tw + x]!, true);\n  textures = { textureSampler: ([u, v]) => filtered([u! + off / tw, v! + off / th]) };\n"),
("    const broken = (wide: boolean) => reachOf(","    const broken = (wide: boolean, off = 0) => reachOf("),
("(x === 22 && y === 22 ? { d: 5 } : {}) }) }, { wide });","(x === 22 && y === 22 ? { d: 5 } : {}) }) }, { wide }, off);"),
("[9, 9, 9, 0], [9, 9, 9, 9], [9, 9, 9, 9]]);\n","""[9, 9, 9, 0], [9, 9, 9, 9], [9, 9, 9, 9]]);
    // A trace of a flat neighbour in the broken tile makes nothing of it flat.
    for (const wide of [false, true]) for (const off of [-0.01, 0.01]) {
      const [told, exact] = [broken(wide, off), broken(wide)];
      for (let j = 2; j < 8; j++) for (let i = 2; i < 10; i++) by(told, i, j).forEach((n, way) => expect(n, `${i}, ${j}, ${way}, off ${off}`).toBeLessThanOrEqual(by(exact, i, j)[way]!));
    }
"""),
])
p=K='/tmp/claude-0/s/999399459739/scratchpad/pm/kreska-lod/narz/mut.py'; s=open(p).read()
a="('zasięg: drugi kafel bez pytania o własny',r,'&& mid.x > 0.0) far',') far',[R])"; assert a in s
s=s.replace(a,"('zasięg: ślad sąsiada liczy się za płaski',r,'far += far * step(1.0,','far += step(1.0,',[R])").replace("'far += step(1.0, vec4(flatAt(1.5, 0.0).x, f","'far += far * step(1.0, vec4(flatAt(1.5, 0.0).x, f")
open(p,'w').write(s)
