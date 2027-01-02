Wszystkie postacie, także tłum i lalka w ekwipunku, mają na każdej jakości płaskie płaty światła i cienia, czystsze kolory i kontur, który gaśnie z odległością. `?shading=dawne` daje wygląd sprzed zmiany (poza szerszym obrysem płaszcza i postaci z kodu w fokusie skanera). Zapis gry bez zmian.

**Dowód**
- `rynek-modele`: 364 wywołania, limit 378.
- Kontur z 2 m jest, z 20 m go nie ma, celownik go przywraca (`sheet-outline.test.ts`, film `pm/c4/film-kontur.mp4`).
- Skaner: cel ma obrys co najmniej 44 mm na każdej siatce, reszta postaci nie jest barwiona (`sheet-scan.test.ts`, `pm/c4/skaner-r3.png`). Dotyczy to też `?shading=dawne`: płaszcz w fokusie miał na main 6,6 mm, a postać z kodu 40 mm.
- Raport figury, kurtka i chowanie skóry czytają normalne z pliku.
- `citySettled` czeka na szyldy i na klatkę bez sondy mokrej ulicy (wcześniej czerwony `npr-perf`, teraz 17/17). Nowa migawka nadbudów: poprzednia trafiła w pierwszą, nieustaloną klatkę (`pm/c4/nadbudowy-klatki.png`).
- Nowa postać w trakcie gry: praca w kawałkach na 9 klatek, wynik ten sam co do bajtu.

**Koszt klatki, main → C4** (SwiftShader, `c4r2/k1`, `c4r2/k2`)
- low: słońce -1%, klinika +3%, tłum +0,5%.
- high: tłum 0%, klinika +6 i +7%, trzecia para odstaje (-32%).

**Nie sprawdzono:** prawdziwy telefon. Lalka w ekwipunku liczy plik jednym ciągiem (72-126 ms przy pierwszym otwarciu), do rejestru.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM