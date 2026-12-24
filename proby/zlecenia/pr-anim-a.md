Animacje Mixamo, etap A (decyzja użytkownika 16.12), ADR-0090 p. 15.

- Kucanie w miejscu: klęk z „Rifle Stand To Kneel”, postój „Rifle Kneel Idle”, wstawanie z „Crouch To Stand” (0,8–2,1 s); `clips/crouch-clips.ts`. Biodra schodzą ok. 0,63 m zamiast 0,37 m.
- Chód w kucki w bok z własnych klipów „crouched sneaking left/right” zamiast lustra.
- Ranny (`rig.hurt`): postój „injured stumble idle”, obrót „injured turn left/right”, wybicie „injured standing jump”.
- Pijany chód i bieg tylko w tablicach (w grze żadna postać nie chodzi pijana; podłączenie wymaga stanu w sim).
- NPC: trzeci klip telefonu „Talking Phone Pacing” (31,9–41,23 s), idle (3)–(5) tylko dla mężczyzn (G-870).
- Narzędzie: `hipsFrom: "stand"`, okno `window` i `turn` dla klipów nóg.

Testy: `crouch-clips.test.ts`, `clip-variants.test.ts`, rozszerzony `leg-clips.test.ts`; dwa istniejące testy dostosowane do nowych zestawów bez zmiany progów. Złoty hash i migawka NPR bez zmian. Tablica ciała 685 → 786 KB (gzip 142 KB), nóg 91 → 117 KB.

Nie sprawdzono wyglądu na zrzutach ani na telefonie.
