P='packages/engine/src/npr/'
def sub(f,*prs):
    t=open(P+f).read()
    for a,b in prs:
        assert t.count(a)==1,(f,t.count(a),a[:90]); t=t.replace(a,b)
    open(P+f,'w').write(t)
sub('paint-look.ts',
('''   * greatest, from and to, it is a crumb of the plaster's grain, and the brush takes it.
   */
  speck: [0.5, 0.8],''','''   * greatest, from and to, it is a crumb of the plaster's grain, and the brush takes it. Low looks at a sector in too few
   * places to tell the two apart, and keeps both.
   */
  speck: [0.88, 0.96],'''),
('''  float least = min(min(line.x, line.y), min(line.z, line.w));
  much *= 1.0 - smoothstep(${PAINT.line.map(f).join(", ")}, most) * (1.0 - smoothstep(${PAINT.speck.map(f).join(", ")}, least / max(most, 0.001)));
''','''  float kept = smoothstep(${PAINT.line.map(f).join(", ")}, most);
${quality === "low" ? "" : `  kept *= 1.0 - smoothstep(${PAINT.speck.map(f).join(", ")}, min(min(line.x, line.y), min(line.z, line.w)) / max(most, 0.001));
`}  much *= 1.0 - kept;
'''))
sub('wall-paint.ts',
('  even: [1.09, 1.07],','  even: [1.06, 1.013],'),
('  dab: { broad: 0.34, fine: 0.16, from: 0.74, more: 0.52 },','  dab: { broad: 0.34, fine: 0.16, from: 0.74, more: 0.52, even: 0.945 },'),
('the paint in the broad ones, from and how much more at the most. */','the paint in the broad ones, from and how much more at the most; `even` gives back the brightness of a plain surface. */'),
('/** The same on a plain surface (the ground, a roof), q in metres. */','/** The same on a plain surface (the ground, a roof), q in metres, 1 on the average. */'),
('  return pow(dabOf(','  return ${f(W.dab.even)} * pow(dabOf('),
('const [toNavy, toRust] = [0.47, 0.25 * rustShare];','const [toNavy, toRust] = [0.58, 0.31 * rustShare];'),
)
