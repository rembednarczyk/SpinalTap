P='packages/engine/src/npr/'
def sub(f,*prs):
    t=open(P+f).read()
    for a,b in prs:
        assert t.count(a)==1,(f,t.count(a),a[:90]); t=t.replace(a,b)
    open(P+f,'w').write(t)
sub('wall-paint.ts',
('power: 0.7, deep: 0.8, black: [0.05, 0.11],','power: 0.8, deep: 1.2, black: [0.05, 0.11],'),
('rustShare: 0.8, hue: 0.4,','rustShare: 0.8, hue: 0.3,'),
('''   * the other. Its paint counts by `power` more than the film's gamma alone gives it, and by `deep` more yet in the near
   * black: the vision's toe spreads the dark by as much, the game's film leaves it as the dusk has it.
''','''   * the other. Its patches and strokes count by `power` more than the film's gamma alone gives them, and by `deep` more yet
   * in the near black: the vision's toe spreads the dark by as much, the game's film leaves it as the dusk has it. The
   * streaks do not, or a dark house would be all icicles.
'''),
("the brightness of its paint over the bare wall's, how the paint lies in a stroke, and","the brightness of its paint over the bare wall's, how the brush laid it (in linear light), and"),
('float strokeBody = 1.0;','float brushLight = 1.0;'),
('  vec3 k = (1.0 + deep * (${f(W.patch.from - 1)} + ${f(W.patch.more)} * patch1)) *','  float laid = (1.0 + deep * (${f(W.patch.from - 1)} + ${f(W.patch.more)} * patch1)) * dab;\n  vec3 k = laid *'),
(' * mix(${f(W.day.streak)}, 1.0, night)) * dab;',' * mix(${f(W.day.streak)}, 1.0, night));'),
('  strokeBody = mix(1.0, ${f(W.shade.body.even)} * (','  float body = mix(1.0, ${f(W.shade.body.even)} * ('),
('  coatLight = dot(k, ${EYE});','  coatLight = dot(k, ${EYE});\n  brushLight = laid * body;\n  brushBody = pow(body, ${GAMMA});'),
('float brushLight = 1.0;','float brushLight = 1.0;\nfloat brushBody = 1.0;') if False else ('float coatLight = 1.0;\n','float coatLight = 1.0;\nfloat brushBody = 1.0;\n'),
('''  float more = ${f(W.shade.power)} * dark + ${f(W.shade.deep)} * (1.0 - smoothstep(${W.shade.black.map(f).join(", ")}, bare));
  return color * pow(coatLight, more) * pow(strokeBody, more + ${GAMMA} * dark) *''','''  float more = ${f(W.shade.power)} * dark + ${f(W.shade.deep)} * (1.0 - smoothstep(${W.shade.black.map(f).join(", ")}, bare));
  return color * pow(brushLight, more * ${GAMMA}) * mix(1.0, brushBody, dark) *'''),
)
