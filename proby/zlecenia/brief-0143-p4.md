# P4: karp nad Neon Koi, patronka na klinice, akwarium w witrynie Neon Koi (ADR-0143)
Przeczytaj /tmp/claude-0/s/999399459739/scratchpad/brief-rules.md (S=/tmp/claude-0/s/999399459739/scratchpad). Decyzja użytkownika 28.12 w docs/decyzje.md: najpierw SZKICE, budowa dopiero po jego wyborze.

## Skąd brać wzór
- Akwarium: S/wizja/src/variants/pelna-moc/materialy.js, typ okna 6 (od linii 90) i funkcja `ryba` (linia 66); wnetrza.js mówi, które okna je mają.
- Karp i patronka: S/wizja/src/variants/polichromia/{elewacje.js (klinika, koi, szczytKoi), rzezba.js, patroni.js (PATRONI.chirurzka)}. Polichromia to inny wariant wizji: bierz z niego kształt i pomysł, a barwy, kreskę i światło z „pełnej mocy”.
- Zdjęcia wizji: S/wizja/shots/pelna-moc-*.png; nowe ujęcia S/wizja/shot.mjs.
## Miejsce w grze
- Neon Koi w66330644: front 21,3 m, dwa nierówne szczyty na krawędzi tarasu, między nimi miejsce; za nim nadbudowa akwedukt cofnięta o 3 m, jej środkowy łuk jest ciemny i ma neonową obwódkę (`superstructure/types/akwedukt.ts`, `facade2077/story.ts`). Neon NEON KOI wisi 1,9–3,1 m nad drzwiami.
- Klinika w67499277: trzecie przęsło na piętrach 2–3 jest wolne (`facade2077/assigned.ts:18` mówi o hologramie, ADR o modelu).
- Wnętrze Neon Koi istnieje (ADR-0038), więc akwarium w witrynie nie może zasłonić drzwi ani kłócić się z tym, co widać przez szybę; ustal to na zdjęciach.
## Szkice (ta porcja)
Na zdjęciach z gry (`pnpm podglad`, `?look=full,elewacje`, 22:00 w deszczu i 13:00) nanieś: karp w trzech wersjach (rzeźba z blachy i neonu, sam neon z rurek, hologram), patronka w dwóch (płaskorzeźba w kapliczce, hologram), akwarium w jednej, z kodu wizji. Przy każdej: wymiary w metrach, cena w trójkątach i światło w procentach ściany (limit 2%), co się rusza, widok z 10, 40 i 80 m. Najwyżej 2 tys. trójkątów na karpia i 1,5 tys. na patronkę; sprawdź wolne miejsce w komórce.
Patronka to dorosła lekarka w fartuchu i płaszczu, spokojna poza, bez ciała na pokaz. Bez znaków prawdziwego kultu: to miejska patronka szwów, nie święta z ołtarza.
Zdarzenia gry: drony, latarnie, kurtyny neonów i kable nie przecinają karpia; skaner go nie podświetla.
Wynik: S/pm/p4/szkice.png (podpisy po polsku), S/pm/p4/raport.md z rekomendacją. Bez zmian w repo, bez pusha.
