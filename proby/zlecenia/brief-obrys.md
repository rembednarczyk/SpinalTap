# Ciągły obrys postaci i szyld nieprześwitujący przez broń (G-2402, G-2407)
Najpierw `brief-rules.md` (ten sam katalog). Paczka: jeden autor, osobny test i commit na glitch. Worktree `obrys-postaci`, gałąź fix/obrys-postaci, od main z #2286.
## G-2402 Obrys rwie się na kreski
Widać z 2-4 m, od strony cienia: kreska przerywana, między nią a ciałem jasny piksel; stopy w dzień prawie bez obrysu. Wzór: ciągła linia ok. 3 mm. Przyczyna nie jest w modelu (tak samo sprzed rysunku ciała).
Podejrzani (hipotezy, sprawdź pomiarem, zanim zmienisz): `npr/outline.ts` (`SHEET_OUTLINE_WIDTH` 3 mm, `LINE_PX`, `lineShare`, `drawSheetLinesBehind` i przesunięcie głębi `stepsBehind`), `npr/figure-line.ts` (`figureKeeps`, `slit`, `thin`, `far` 4-5 m), zszycie obu kresek oraz wygładzanie krawędzi, które miesza tło z kreską.
Próg: na obrysie ramienia i nogi Seki z 2, 3 i 4 m, w dzień i w nocy, high i low, najwyżej 5 % długości bez kreski i żadnej jasnej szpary. Pomiar z klatek gry, maska postaci z bufora normalnych (znak postaci), nie ręczne wskazanie.
Nie psuć: brak kresek w szczelinach włosów i kołnierza (`slit`, `thin`, testy figure-line), pełna linia do ok. 6 m i zanik do ok. 10 m, kreska miasta co do piksela bez zmian, cieniowanie przyjęte przez użytkownika („cieniowanie odpowiada”). Linia nie grubsza niż dziś tam, gdzie dziś jest ciągła.
## G-2407 Szyld świeci przez broń
#2286 gasi poświatę tła na tym, co poruszają kości (`FIGURE_MARK` 0 w alfie normalnych). Broń w ręku i w kaburze, pochwa i paski kości nie mają, więc mają znak miasta. Znak dla nich ma działać na poświatę (`figure-glow.ts`, `mark < 0.5`), a NIE zmieniać kreski broni w `line-art.ts` (alfa ma dwa bity, czyli cztery wartości: jest miejsce na osobny znak). Broń leżąca na ulicy i broń w witrynie zostają miastem. Świecące części broni świecą jak dziś.
## Dowód
Zdjęcia par narzędziem z `zdjecia.md` na GitHubie: Seki, Mori i strażnik z 2, 3, 4 m, dzień 13:00 i noc, z przodu i z tyłu; pistolet i ostrze przed neonem. Arkusz `pm/obrys-postaci/ark.png` (przed | po, wycinek x3). Koszt klatki low i high przed i po. Migawki e2e, które się zmienią: lista i obraz.
## Kolizje
#2288 (`cloth-room.ts`, model Seki), E14j (`loadout.ts`, dobywanie), HUD (ui). Nie ruszaj modeli.
Opis PR: `pr-obrys.md`, mutacje: `docs/mutacje/obrys-postaci.json`.
