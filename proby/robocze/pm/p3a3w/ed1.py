p='packages/engine/src/npr/wall-town.ts'; s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r('''  /** The damp: at state 0,''','''  /** From this state on a wall is an old one: it has the patches and the chips of its high plinth, and its runs of water are so much stronger. */
  aged: { from: 0.99, runs: 1.13 },
  /** The bare patches of an old wall, one between two windows of the first storeys over its ground floor: one to so many metres of the wall, where in its share of it, among how many storeys, half its width and its height (m), and how frayed. */
  patch: { every: 10, at: [0.35, 0.3], rows: 2, size: [0.43, 0.56], fray: 0.5 },
  /** The chips of a high plinth: one to so many metres along and down, where in them (the first and how much further, along by shares and down in m), half its width at the least and how much more (m), how high it is by that, and how frayed. */
  chip: { every: [7, 2], along: [0.2, 0.6], down: [0.9, 0.4], half: [0.17, 0.13], high: 0.8, fray: 0.25 },
  /** The damp: at state 0,''')
r('''seam: 0.4, far''','''seam: 0.7, far''')
r('''cover: 0.62, night: 1.28,''','''cover: 0.62, night: 1.47, rim: 1.75,''')
r('''how much of it covers and how light it is by night;''','''how much of it covers and how light it is by night; how light a chip's broken edge is by night;''')
r('''  /** How light the brick is over the fronts' own. */
  brick: 1.4,
''','''  /** How light the brick is over the fronts' own, and its turn on a phone, whose picture is a little yellower. */
  brick: 1.4,
  phone: [1.03, 0.95, 0.9],
''')
r('''#if defined(${WORN}) && defined(FACADE)
/** The wear of a wall of the city''','''#if defined(${WORN}) && defined(FACADE)
/** How far inside a bare spot p is (m from its edge), round its middle c, half as wide and as high as r. */
float townSpot(vec2 p, vec2 c, vec2 r) {
  return min(r.x, r.y) * (1.0 - length((p - c) / r));
}

/** How far inside a patch of an old wall q is (m): at every ten metres or so of the wall one of its piers has one. */
float townPatch(vec2 q, float bays, float bay, float ground, float storey, float floors, float house) {
  float pier = floor(q.x / bay + 0.5);
  float share = bays > 0.5 ? bays * bay / max(floor(bays * bay / ${f(T.patch.every)} + 0.5), 1.0) : ${f(T.patch.every)};
  float part = floor(pier * bay / share);
  float turn = hash(vec2(part + 0.5, house + bays));
  float chosen = max(floor((part + ${f(T.patch.at[0])} + ${f(T.patch.at[1])} * turn) * share / bay + 0.5), 1.0);
  if (abs(pier - chosen) > 0.5 || (bays > 0.5 && chosen > bays - 0.5)) return -9.0;
  float row = floor(hash(vec2(part + 7.5, house + bays)) * min(floors, ${f(T.patch.rows)})) + 0.5;
  return townSpot(q, vec2(pier * bay, ground + row * storey), vec2(${two(T.patch.size)}));
}

/** How far inside a chip of a high plinth it is (m), so far along and down from its upper edge. */
float townChip(vec2 at, float house) {
  vec2 every = vec2(${two(T.chip.every)});
  vec2 part = floor(at / every);
  vec2 turn = vec2(hash(part + house + 0.5), hash(part + house + 9.5));
  float half0 = ${f(T.chip.half[0])} + ${f(T.chip.half[1])} * turn.y;
  return townSpot(at, vec2((part.x + ${f(T.chip.along[0])} + ${f(T.chip.along[1])} * turn.x) * every.x, part.y * every.y + ${f(T.chip.down[0])} + ${f(T.chip.down[1])} * turn.y), vec2(half0, ${f(T.chip.high)} * half0));
}

/** The wear of a wall of the city''')
r('''  inside = min(inside, ${f(W.kept.rise)} * (open - ${f(T.keep)}));
''','''  // An old wall has its patches, and its high plinth chips under the upper edge.
  bool aged = state > ${f(T.aged.from)};
  if (aged && !slab && plinth) inside = max(inside, ${f(W.kept.rise)} * (townChip(vec2(q.x, down), house) + ${f(T.chip.fray)} * (s2.g - 0.5)));
  if (aged && !slab && windows && floors > 0.5) inside = max(inside, ${f(W.kept.rise)} * (townPatch(q, bays, bay, ground, storey, floors, house) + ${f(T.patch.fray)} * (s2.g - 0.5)));
  inside = min(inside, ${f(W.kept.rise)} * (open - ${f(T.keep)}));
''')
r('''  damp = max(damp, 0.7 * smoothstep(0.0, 0.1, under)''','''  damp = max(damp, 0.7 * (aged ? ${f(T.aged.runs)} : 1.0) * smoothstep(0.0, 0.1, under)''')
r('''${f(T.runs.much)} * drip);''','''${f(T.runs.much)} * (aged ? ${f(T.aged.runs)} : 1.0) * drip);''')
r('''  k *= mix(1.0, ${f(T.rim)}, smoothstep(''','''  k *= mix(1.0, slab ? mix(${f(T.rim)}, ${f(T.slab.rim)}, night) : ${f(T.rim)}, smoothstep(''')
r('''  wearBrick = brick;
  wearKiln = ${f(T.brick)}''','''#ifdef ${WORN_LITE}
  brick *= vec3(${two(T.phone)});
#endif
  wearBrick = brick;
  wearKiln = ${f(T.brick)}''')
open(p,'w').write(s)
