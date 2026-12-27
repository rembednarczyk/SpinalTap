p='packages/engine/src/npr/neon-look.ts'
s=open(p).read()
a="""    vec3 wall = neonWall(color, min(albedo * pow(neonDim, ${f(L.pastel)}), vec3(1.0)), l, known);
    wall = neonHouse(wall, neonHue, l, floor(fract(vUV2.y) * 256.0) / 256.0, neonStucco(vUV, vUV2, n, dist), known, neonNight);
    color = mix(wall, color, glass.a);
"""
b="""    vec3 wall = neonWall(color, min(albedo * pow(neonDim, ${f(L.pastel)}), vec3(1.0)), l, known);
    vec3 house = neonHouse(wall, neonHue, l, floor(fract(vUV2.y) * 256.0) / 256.0, neonStucco(vUV, vUV2, n, dist), known, neonNight);
#ifdef DUSK
    // A monument stands in its floodlight: its own colour and brightness, and the light by a sign over them (P1b).
    house = mix(house, neonMonument(color, wall), kept);
#endif
    color = mix(house, color, glass.a);
"""
assert a in s
s=s.replace(a,b)
a="""/** A wall at night in the one colour of its house"""
b="""/** A floodlit monument's wall: what the neons' light adds to its own colour, up to \\`room\\` more. */
vec3 neonMonument(vec3 color, vec3 wall) {
  vec3 more = wall - color;
  return color + more / (1.0 + dot(more, ${EYE}) / ${f(L.knee.room)});
}

"""+a
assert s.count(a)==1
s=s.replace(a,b)
open(p,'w').write(s)
