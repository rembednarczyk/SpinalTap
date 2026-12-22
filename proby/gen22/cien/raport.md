# Próba „cień”: cieniowanie arkuszowe w renderze gry (22.12)
Kopia `packages/engine/src` ze zmianami (`lata.py`, `engine/src`), zbudowana z całą grą i stroną podglądu. W repo nic nie zmieniłem. Mori B ma plik `mori-b.vrm` (2,7 MB, 14 materiałów), wczytuje się w podglądzie i w grze, szkielet i animacje działają.

## Arkusze
- `arkusz_rozmowa_gra.png`: pełna gra, Kaito, Seki, Mori B; klinika, ulica nocą, dzień; dziś, sam preset, shader.
- `arkusz_miasto.png`: ulica z budynkami, granica cienia budynku, dzień i noc.
- `arkusz_para_podglad.png`: Mori i Seki z bliska (strona podglądu, bez miasta). `arkusz_wzor.png`: wzór obok wyniku.
- `arkusz_plik_postaci.png`: ten sam shader z mapą cienia i gładkimi normalnymi oraz bez nich.

## Co daje sam preset (fill 0,55 → 0,18, rim 0,55 → 0,2; dwie liczby)
- Znika wybielenie twarzy Seki w klinice (29 % → 1 % pikseli prawie białych), widać płaty cienia, a postać ciemnieje w cieniu budynku.
- Zostają pomarańczowa skóra Moriego, czarne ubrania i magenta przy spince Seki. Nocą twarz jest za ciemna (średnia jasność twarzy Seki 85 → 41). Do wzoru nadal daleko (ocena okiem).

## Co wymaga shadera
- **Kolor tekstur.** Tekstury postaci są w grze dekodowane z sRGB i nigdy nie kodowane z powrotem. Stąd pomarańczowa skóra i czarne ubrania. Ta poprawka daje bardzo dużo.
- Światło kluczowe po stronie słońca względem kamery, dwa twarde progi, kolor cienia osobny dla skóry, ubrania, włosów i oczu, ściśnięcie jasności poniżej bieli, światło z tyłu z jednej strony.
- Osobne czytanie cienia miasta i cienia postaci. Biały rękaw Kaito w cieniu budynku ma 0,73 jasności ze słońca; dziś 1,02, czyli postać dziś nie reaguje na cień budynku. Bruk ma 0,34.
- Wynik okiem: z bliska bardzo blisko wzoru. W dzień w cieniu budynku twarze są trochę przygaszone (współczynnik 0,5 do strojenia).

## Co wymaga pliku postaci
- **Mapa cienia twarzy** (kanał R, `occlusionTexture`): cień w oczodole, pod wargą i żuchwą. Bez niej Mori jest płaski i młodszy. Ma ją tylko Mori B; Seki i Kaito wyglądają dobrze bez niej.
- **Gładkie normalne:** przy siatce B różnica jest mała. Sprawdzone tylko na niej, na starych modelach nie.

## Pomiary (SwiftShader, 960 × 540, maszyna obciążona przez inne prace)
- Czas procesora na klatkę, mediana 5 serii po 6 klatek: dwie postacie z bliska 357 / 360 / 363 ms (dziś / preset / shader), trzy postacie 392 / 405 / 438 ms. Shader kosztuje od 2 do 12 %, przy rozrzucie serii ok. 10 %. Czas zegarowy był zbyt zaszumiony, żeby coś z niego wnioskować. Na prawdziwym GPU nie mierzyłem.
- Linie: `toon-shader.ts` +75 −8; fabryka, materiały i wczytywanie modelu ok. +33 −5 (bez przełącznika próby).
- Migawki NPR (4). `reference-m0`: zmierzone, między wyglądami różni się 0,3 % pikseli, więc sama zmiana raczej nie przekroczy progu 2 % (zdjęcie sprzed ostatniej linii shadera, tej o cieniu miasta). Ocenione z treści, nie uruchomione: `w3-gunner-cover-low` (postać na cały kadr) i `market-shopper-bag` (duży parasol) prawie na pewno do wymiany, `noc-reflektory` bez zmian.

## Ryzyka
1. W ruchu kamery gra ma jedną mapę cieni, rozdziela ją dopiero po chwili postoju. Wtedy własny cień postaci może ściemnić ją jak cień budynku i przeskoczyć po zatrzymaniu. Trzeba zawsze rozdzielać mapy w `shadow-maps.ts`; nie sprawdzone.
2. Światło zależy od kamery, więc płaty cienia wędrują przy obrocie. Nie oglądałem tego w ruchu.
3. Zmiana obejmuje wszystko z presetem postaci: przechodniów i rekwizyty. Parasol zmienił kolor z różowego na czerwony.
4. Tony rozpoznaję po nazwach materiałów VRoid; inne modele dostaną ton ubrania.
5. Kontur został bez zmian: na okularach i włosach jest przerywany, a we wzorze gładki.

## Usterka znaleziona przy okazji
`kaito.vrm` (jedyny z kolorami wierzchołków) rysuje się bez zapisu głębi: znikają włosy z przodu i tęczówki. Poprawka to jedna linia w `model-library.ts` (`hasVertexAlpha = false`). Jest wliczona we wszystkie trzy kolumny arkuszy, żeby porównanie było uczciwe.

## Rekomendacja
Zmiana shadera za przełącznikiem, z ADR-em: najpierw kolor tekstur i tony, potem stałe rozdzielenie map cieni, na końcu mapa cienia w plikach postaci nazwanych. Sam preset pominąć, bo psuje noc. Usterkę Kaito naprawić osobno od razu.
**Pytanie do użytkownika:** czy nowe cieniowanie mają dostać wszystkie postacie razem z tłumem (rekomendacja, bo inaczej style się rozjadą), czy tylko Seki i obsada z rozmów?
