# Ocena wzorcowego fragmentu ulicy: od kliniki do Neon Koi (ADR-0143, kolejka Lp. 207)
S=/tmp/claude-0/s/999399459739/scratchpad. Bez kodu i bez commitów. Repo /home/user/SpinalTap (main ca635a3c5, tylko odczyt).
Użytkownik ustalił 24.12: ten fragment ma dojść do **8/10 w każdej cesze obok wizji**, zanim styl pójdzie na resztę miasta i Bramę Krakowską.

## Materiał
- Gra: S/fragment/zdj1/po/*.png (main, `look=full,elewacje`, noc i deszcz; `dzien-*` 13:00 bez deszczu; `tel-*` jakość telefonu; `farba-*` z plamami farby i światłem na postaciach; `ruch-*` po trzy klatki co 4 cm kamery).
- Wizja, te same kamery: S/wizja/shots/pelna-moc-{zdobienia,prog,dachy,mega}.png. Szkice mroku, na które zgodził się użytkownik: S/wizja/shots/mrok/{klinika,deptak}-szkic-mrok1.png.
- Liczby wizji: docs/plany/karta-wizji.md. Decyzja i odstępstwa: docs/adr/0143-pelna-moc-kierunek-obrazu-miasta.md. Decyzje użytkownika: grep w docs/decyzje.md od 22.12.
- Arkusze obok siebie zrób sam (PIL), każdy do 1600 px szerokości, w S/fragment/<twój katalog>/. Do szczegółów bierz wycinki z pełnych plików. Barwy, udziały i liczby mierz, nie zgaduj. Zapisuj pliki tylko w swoim katalogu.

## Cechy (0-10)
1. detal elewacji (gzymsy, okna, portal, sieć, faktura ścian, ślady wieku)
2. głębia i sylwetka (relief, nadbudowy, linia dachów, okna z wnętrzem)
3. światło i mrok (wyspy światła na ulicy, neony na ścianach, czytelność)
4. mokra ulica i mgła
5. kreska i barwa (tusz, paleta; farbę oceń osobno, bo jest wyłączona)
6. ozdoby nad ulicą i znaki lokalu (lampiony, kurtyny neonów, kable, szyld i karp Neon Koi, akwarium, mural)
7. plan daleki i widok z góry
8. zieleń i mała architektura (drzewa, ławki, latarnie, bruk)

## Odstępstwa zamierzone, za które nie odejmujesz
Mroczniej niż w wizji (cień 55-65 % kadru), nasze megabudowle zamiast wachlarza Tessenu, nasze postacie, prawdziwe obrysy i zabytki, farba wyłączona do decyzji użytkownika, mural zamiast rzeźby patronki, wariant A karpia, szyld „fala”, mniej zniszczeń w centrum, sterczyny i arkady koronki dachu kliniki odłożone. Zieleń i mała architektura (P3g) oraz widok z góry (P3h) mają własne, późniejsze etapy: oceń je, ale zapisz, że niska nota wynika z niezrobionego etapu.

## Co oddać
Na każdą cechę: nota, dwa zdania z dowodem (kadr, miejsce, liczba) i lista różnic. Każda różnica: kadr, miejsce w kadrze, co jest w wizji, co w grze, konkretna propozycja z liczbą, przewidywany zysk noty, rozmiar (S, M, L), plik albo moduł, jeśli da się wskazać (`git grep`). Osobno: błędy (migotanie, dziury, przebicia, znikające części), niezależnie od wizji; na `tel-*` osobna nota ogólna i trzy najważniejsze różnice. Bądź surowy i uczciwy: 8 znaczy „obok wizji nie odstaje”. Bez myślników em, prosty polski.
