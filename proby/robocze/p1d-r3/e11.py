p='packages/engine/src/npr/paint-look.ts'; t=open(p).read()
for a,b in [
('''  kept *= 1.0 - smoothstep(${PAINT.speck.map(f).join(", ")}, min(min(line.x, line.y), min(line.z, line.w)) / max(most, 0.001));
''','''  // The way it goes on, taken on both its sides, so that a crumb of two pixels, which has one beside it, is still a crumb.
  vec4 on = 0.5 * (line + max(1.0 - (mine + ${LINE_DARK}) / (max(here, across) + ${LINE_DARK}), 1.0 - (min(here, across) + ${LINE_DARK}) / (mine + ${LINE_DARK})));
  kept *= 1.0 - smoothstep(${PAINT.speck.map(f).join(", ")}, min(min(on.x, on.y), min(on.z, on.w)) / max(most, 0.001));
'''),
]:
    assert t.count(a)==1; t=t.replace(a,b)
open(p,'w').write(t)
