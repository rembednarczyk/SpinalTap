# Wiatr (P3g-2), notatki z 31.12
- Liście rozpoznaje już dziś alfa wierzchołka 0,78–0,84 (`npr/leaf-light.ts`), więc w `toon-shader-vertex.ts` obok kałuż (DRESS_FLAGS + VERTEXCOLOR) wystarczy przesunięcie `wp` z pola wiatru (pozycja świata, czas, siła). Uniform jak `wetness` w `toon-wet-ground.ts`.
- Tusz i głębia: GeometryBufferRenderer Babylona 9.32 ma własny shader bez koloru; zna tylko position i normal. Pomysł: długość normalnej liścia 0,5 jako znacznik (shadery normalizują), przesunięcie wstrzyknięte przez `CUSTOM_VERTEX_DEFINITIONS` albo tak, jak `npr/gbuffer-cut-outs.ts` już zmienia ten shader. Sprawdzić obwódkę (outlinePass) i warm-up.
- Cień: mapa statyczna stoi, gdy gracz stoi (`shadow-maps.ts`), więc ruch cienia wymaga rysowania jej co klatkę albo przesunięcia próbki u odbiorcy. Najpierw zmierzyć.
- Gałęzie stoją, liście płyną do ok. 5–8 cm; krzewy i żywopłoty mniej (rdzeń stoi).
- Skok na 110 i 170 m: przenikanie rastrem (`dither`) albo rosnące liście z odległością.
- Liście przy klinice z bliska ok. 0,5 m: zmniejszyć.
