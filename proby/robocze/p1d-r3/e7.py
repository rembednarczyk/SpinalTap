P='packages/engine/src/npr/'
def sub(f,*prs):
    t=open(P+f).read()
    for a,b in prs:
        assert t.count(a)==1,(f,t.count(a),a[:90]); t=t.replace(a,b)
    open(P+f,'w').write(t)
sub('wall-paint.ts',
('''   * A wall in the shade, where no light has an edge to move: all of it under the one brightness of the screen, none over
   * the other. Its paint counts by `power` instead of the film's gamma: the vision's toe spreads the dark by as much, the
   * game's film leaves it as the dusk has it. Patches of 9 and 5 m go from the one colour to the next.
   */
  shade: {
    from: 0.12, to: 0.36, power: 0.8,
    size: [9, 5], plum: "#443c66", navy: "#344668", rust: "#5a3c56", toNavy: [0.35, 0.65], toRust: [0.55, 0.8], rustShare: 0.8,
    /** How much of the house's own hue comes back: the dusk's grey and the film's plum make all of them alike. */
    own: 0.5,
    /** The least light on a wall, and from which brightness on none is added: only a wall's, so that who stands before it stays dark. */
    floor: [0.03, 0.06],
  },''','''   * A wall in the shade, where no light has an edge to move: all of it under the one brightness of the screen, none over
   * the other. Its paint counts by `power` more than the film's gamma alone gives it, and by `deep` more yet in the near
   * black: the vision's toe spreads the dark by as much, the game's film leaves it as the dusk has it.
   */
  shade: {
    from: 0.12, to: 0.36, power: 0.7, deep: 0.8, black: [0.05, 0.11],
    /** Patches of 9 and 5 m go from the one colour to the next; what is left of their hue in the screen's values. */
    size: [9, 5], plum: "#443c66", navy: "#344668", rust: "#5a3c56", toNavy: [0.35, 0.65], toRust: [0.55, 0.8], rustShare: 0.8, hue: 0.4,
    /** How much of the house's own hue comes back: the dusk's grey and the film's plum make all of them alike. */
    own: 0.4,
    /** The least light on a wall, and from which brightness on none is added: only a wall's, so that who stands before it stays dark. */
    floor: [0.04, 0.08],
  },'''),
('  dab: { broad: 0.34, fine: 0.16, from: 0.74, more: 0.52, even: 0.945 },','  dab: { broad: 0.34, fine: 0.16, from: 0.74, more: 0.52, power: 0.8, even: 0.945 },'),
('`even` gives back the brightness of a plain surface. */','on a plain surface they count by `power`, for it has nothing else, and `even` gives back its brightness. */'),
('.rgb), ${f(W.shade.power)});\n}','.rgb), ${f(W.dab.power)});\n}'),
('/** What the shade adds to a wall\'s paint, the brightness of the one it has anywhere, and the house\'s own hue: for \\`wallShade\\`. */','/** The hue of the shade on a wall, the brightness of its paint over the bare wall\'s, and the house\'s own hue: for \\`wallShade\\`. */'),
('vec3 shadeCoat = vec3(1.0);','vec3 shadeHue = vec3(1.0);'),
('wallDab = pow(dab, ${f(W.shade.power)});\n  shadeCoat = mix(','wallDab = pow(dab, ${f(W.dab.power)});\n  shadeHue = mix('),
('''  // In the shade the strokes count by its power, and not by the film's gamma alone.
  shadeCoat = pow(shadeCoat, vec3(${f(W.shade.power)})) * pow(dab, ${f(Number((W.shade.power - 1 / FILM.gamma).toFixed(6)))});
''',''),
('''  return color * mix(vec3(1.0), shadeCoat, dark) * pow(max(ownHue, 0.05), vec3(dark * ${f(W.shade.own)}));
''','''  float more = ${f(W.shade.power)} * dark + ${f(W.shade.deep)} * (1.0 - smoothstep(${W.shade.black.map(f).join(", ")}, bare));
  return color * pow(coatLight, more) * pow(shadeHue, vec3(dark * ${f(W.shade.hue)})) * pow(max(ownHue, 0.05), vec3(dark * ${f(W.shade.own)}));
'''),
)
sub('paint-look.ts',('  dim: [0.05, 0.2],','  dim: [0.03, 0.2],'))
