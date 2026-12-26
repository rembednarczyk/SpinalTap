P='packages/engine/src/npr/'
def sub(f,*prs):
    t=open(P+f).read()
    for a,b in prs:
        assert t.count(a)==1,(f,t.count(a),a[:90]); t=t.replace(a,b)
    open(P+f,'w').write(t)
sub('wall-paint.ts',
('''  /** The strokes in a surface's colour: the broad and the fine ones' shades, and the paint in the broad ones, from and how much more at the most; on a plain surface they count by `power`, for it has nothing else, and `even` gives back its brightness. */
  dab: { broad: 0.34, fine: 0.16, from: 0.74, more: 0.52, power: 0.8, even: 0.945 },
''','''  /** The strokes in a surface's colour, the broad and the fine ones; on a plain surface the broad ones alone, and they count by `power`, for it has nothing else. */
  dab: { broad: 0.34, fine: 0.16, power: 0.7 },
'''),
('power: 0.7, deep: 0.8, black: [0.05, 0.11],\n','''power: 0.7, deep: 0.8, black: [0.05, 0.11],
    /** How the paint lies in a stroke, thin at its edge: from and how much more at the most, and what gives the mean of it back. */
    body: { from: 0.74, more: 0.52, even: 0.945 },
'''),
('''/** The strokes of the broad brush in the colour, about 1; s = what \\`paintSampler\\` holds there. In linear light. */
float dabOf(vec3 s) {
  return (1.0 + ${f(W.dab.broad)} * (s.g - 0.5)) * (${f(W.dab.from)} + ${f(W.dab.more)} * s.b);
}
/** The same on a plain surface (the ground, a roof), q in metres, 1 on the average. */
float dabAt(vec2 q) {
  return ${f(W.dab.even)} * pow(dabOf(texture2D(${PAINT_SAMPLER}, q / ${f(W.brush.size[0])}, ${f(W.soft)}).rgb), ${f(W.dab.power)});
}''','''/** The strokes in the colour of a plain surface (the ground, a roof), about 1; q in metres. */
float dabAt(vec2 q) {
  return pow(1.0 + ${f(W.dab.broad)} * (texture2D(${PAINT_SAMPLER}, q / ${f(W.brush.size[0])}, ${f(W.soft)}).g - 0.5), ${f(W.dab.power)});
}'''),
('float coatLight = 1.0;','float coatLight = 1.0;\nfloat strokeBody = 1.0;'),
('the brightness of its paint over the bare wall\'s, and','the brightness of its paint over the bare wall\'s, how the paint lies in a stroke, and'),
('mix(1.0, dabOf(broad) * (1.0 + ${f(W.dab.fine)} * fine), open);','mix(1.0, 1.0 + ${f(W.dab.broad)} * (broad.g - 0.5) + ${f(W.dab.fine)} * fine, open);\n  strokeBody = mix(1.0, ${f(W.shade.body.even)} * (${f(W.shade.body.from)} + ${f(W.shade.body.more)} * broad.b), open);'),
('pow(coatLight, more) *','pow(coatLight, more) * pow(strokeBody, more + ${GAMMA} * dark) *'),
('  even: [1.06, 1.013],','  even: [1.088, 1.035],'),
)
