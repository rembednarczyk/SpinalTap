## Co i dlaczego
Generator flory (`pnpm flora`, ADR-0143 P3g, polecenia użytkownika z 31.12): drzewa, krzewy, żywopłoty i opadłe liście z przepisów, rysowane w grze naszą korą i naszymi liśćmi.

- `tools/flora`: 15 drzew (po trzy na lipę, klon, kasztanowiec, dąb i topolę), 3 krzewy, 2 odcinki żywopłotu, 2 zaspy liści. Z modeli bierze tylko osie gałęzi i miejsca liści, tabela w `flora-shapes.generated.ts`.
- Liście (`leaf-forms.ts`, użytkownik 31.12): obrys gatunku z czterech trójkątów zamiast rombu, o połowę mniej liści, więc koszt drzewa bez zmian. Drzewa przy klinice też, także na `low`.
- Gra (`tree-grown.ts`, `plants-grown.ts`): tylko w pełnym wyglądzie i nie na `low`. Gładkie drzewa (ok. 1/3), kolizje i mapa bez zmian.
- Autorzy: wpis „Free Tree” z warunkami strony.

## Sprawdzone
- Testy generatora, drzew, krzewów, żywopłotów i liści, typy, lint. Trzy testy (`map-city` ×2, `scan-loads`) przekroczyły lokalnie 20 s pod obciążeniem; czasy na main i na gałęzi, mierzone na przemian, są takie same.
- Zdjęcia przed i po z GitHuba. Wykryły błąd, którego testy nie widziały: poza kliniką model wybierany był modulo `PROP_SHAPES` i stały dawne kule; test sprawdza teraz `nearModel`.
- Trójkąty na drzewo jak dziś (5,9–9,1 tys.), krzew 2,4 tys., żywopłot ok. 0,6 tys. na metr. Liście najwyżej ok. 66 tys. trójkątów w najgęstszym miejscu.

## Niesprawdzone
Telefon i czas klatki na karcie graficznej.


🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
