def ed(p,rs):
    s=open(p).read()
    for a,b in rs:
        assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
    open(p,'w').write(s)
ed('src/npr/film-curve.ts',[
('''    share: 0.6,
''','''    share: 0.6,
    /** Metres from which a shadow keeps its haze's navy instead, to which, and the share left there: a whole town in plum turned pink. */
    far: [80, 220, 0.2],
'''),
('''uniform vec3 filmTone;
''','''uniform vec3 filmTone;
/** How far off the pixel is, 0..1 (\\`FILM.shadow.far\\`). */
float filmFar = 0.0;
'''),
('''${f(FILM.shadow.share)} * cold''','''mix(${f(FILM.shadow.share)}, ${f(FILM.shadow.far[2])}, filmFar) * cold'''),
])
ed('src/npr/paint-look.ts',[
('import { FILM_GLSL } from','import { FILM, FILM_GLSL } from'),
('''d)) : ${f(PAINT.far[2])};
''','''d)) : ${f(PAINT.far[2])};
  filmFar = d > 0.0 ? smoothstep(${f(FILM.shadow.far[0])}, ${f(FILM.shadow.far[1])}, d) : 1.0;
'''),
])
