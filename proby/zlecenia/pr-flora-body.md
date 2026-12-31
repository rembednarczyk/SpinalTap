## Co i dlaczego
Generator flory (`pnpm flora`, ADR-0143 P3g, polecenia użytkownika z 31.12): drzewa, krzewy, żywopłoty i opadłe liście z przepisów, rysowane w grze naszą korą i naszymi liśćmi.

- `tools/flora`: 15 drzew (po trzy na lipę, klon, kasztanowiec, dąb i topolę), 3 krzewy, 2 odcinki żywopłotu, 2 zaspy liści. Z modeli bierze tylko osie gałęzi i miejsca liści, tabela w `flora-shapes.generated.ts`.
- Liście (`leaf-forms.ts`, użytkownik 31.12): obrys gatunku z czterech trójkątów zamiast rombu, o połowę mniej liści, więc koszt drzewa bez zmian. Drzewa przy klinice też, także na `low`.
- Gra (`tree-grown.ts`, `plants-grown.ts`): tylko w pełnym wyglądzie i nie na `low`. Gładkie drzewa (ok. 1/3), kolizje i mapa bez zmian.
- Autorzy: wpis „Free Tree” z warunkami strony.

## Sprawdzone
- Testy generatora, drzew, krzewów, żywopłotów i liści, typy, lint. Trzy testy (`map-city` ×2, `scan-loads`) przekroczyły lokalnie 20 s pod obciążeniem; czasy na main i na gałęzi, mierzone na przemian, są takie same.
- Zdjęcia przed i po z GitHuba. Wykryły błąd, którego testy nie widziały: poza kliniką model wybierany był modulo `PROP_SHAPES` i stały dawne kule; test sprawdza teraz `nearModel`.
- Trójkąty na drzewo jak dziś (5,9–9,0 tys.), krzew ok. 2,4 tys., żywopłot ok. 0,6 tys. na metr, opadłe liście ok. 0,4 tys. na drzewo. Od 110 m krzew i żywopłot to rdzeń z kilkoma dużymi liśćmi, a opadłych liści nie ma.
- Zieleń i ogrodzenia w kadrze razem, przed i po: (968,5; 637,5) 1,39 → 1,63 mln, klinika 0,87 → 1,02 mln, (558; 126) 0,98 → 1,22 mln.
- Każdy pień i konar jest jedną siatką bez szczelin na zgięciach (uwaga kontroli), test sprawdza każdą krawędź.

## Niesprawdzone
Telefon i czas klatki na karcie graficznej.


🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
