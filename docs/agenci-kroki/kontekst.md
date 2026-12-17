# Krok: kontekst agenta, nowy zamiast wznowionego

Sekcja kroku zasad agentów (rdzeń: `docs/agenci-zasady.md`). Dotyczy głównie orkiestratora: kiedy wznowić agenta, a kiedy uruchomić nowego.

## Świeży zamiast wznowionego (4.12, prośba użytkownika o czyszczenie sesji)
Agent nie wykona `/clear`: komendy z ukośnikiem działają tylko w wiadomości użytkownika. Odpowiednikiem czyszczenia jest nowy agent, bo każde wywołanie `Agent` startuje z pustym kontekstem, a wznowienie przez SendMessage niesie całą wcześniejszą rozmowę.
- **Wznów** (SendMessage) tylko w dwóch przypadkach. Pierwszy: przerwę (limit API, restart). Drugi: poprawki do tego samego PR po weryfikacji, gdy agent zużył najwyżej ok. 300 tys. tokenów (linia `subagent_tokens` w powiadomieniu). Wtedy jego wiedza o zmianie jest warta więcej niż pusty kontekst.
- **Uruchom nowego** przy nowym zadaniu, następnym etapie albo następnym commicie planu (także dla stałej roli `lublin-rozrost`: rola jest stała, a agent każdego commitu nowy), przy poprawkach agenta powyżej ok. 300 tys. tokenów i przy trzeciej rundzie tej samej poprawki. Brief nowego agenta wskazuje gałąź, ostatni SHA, ścieżki do raportu autora i raportów weryfikatora w scratchpadzie oraz listę uwag do zrobienia. Nie wkleja całej historii.
- Agent sam kończy pracę raportem, a długie szczegóły zapisuje do pliku w scratchpadzie (rdzeń, „Raport”), żeby następny agent mógł zacząć od pliku zamiast od rozmowy.

## Mapa systemu fizyki aut (ADR-0121 (d))
Przy fizyce aut zacznij od `docs/mapa/auta/_index.md` (karty z cytatami `plik symbol` bez numeru linii, linię daje `grep -n`; Hits / Does not hit), nie od modułów po kolei; autor zmiany, która usuwa albo przenosi cytowany symbol, poprawia karty w swoim commicie `docs:` i puszcza `pnpm mapa:index`, a test `tools/mapa` pokazuje, którego symbolu nie ma w pliku.

## Skąd zasady czekania (decyzja użytkownika 12.12)
Autorzy wydawali 14–37% tokenów na czekanie na testy i czytanie logów, a 8–25% na bramki. Stąd reguły w rdzeniu, „Czekanie i wyniki poleceń”: jedno wywołanie czekania, ograniczony wynik poleceń, duży plik wycinkami.

## Skąd kontrakty wejść (ADR-0121 (b))
To, co agent wczyta przed pierwszą pracą, niesie do końca: 23–33% jego tokenów. Dlatego każda definicja agenta ma sekcję „Wejścia” (co wczytać, czego nie wczytywać w całości, budżet startu), a brief podaje dokładne ścieżki i sekcje. Budżet sprawdza sonda kontekstu (`tools/kontekst`, etap E2).

## Sonda kontekstu po hand-backu (ADR-0121 (e))
Orkiestrator puszcza `pnpm kontekst <agentId>` po każdym hand-backu, bo agent nie widzi własnego zużycia. `agentId` bierze z powiadomienia o zakończeniu agenta. Sonda drukuje tury, tokeny, czytane na starcie wobec budżetu roli, 5 źródeł kosztu skumulowanego i ostatnią linię `Kontekst: …`. Definicje: `tools/kontekst/README.md`. Od ADR-0122 P6 hook `SubagentStop` dopisuje tę linię sam do `~/.claude/kontekst-dziennik.md` (`docs/agenci-kroki/orkiestracja.md`), więc ręczna sonda jest potrzebna tylko przy pełnym raporcie albo przy linii `błąd sondy`.
- `Kontekst: w normie` zostaje poza notatką.
- Każdą inną linię `Kontekst: …` orkiestrator przepisuje do notatki o agencie i do następnego briefu tej roli:
  - `start ponad budżet`: zawęź wejścia briefu (ścieżki, sekcje, wycinki zamiast całych plików);
  - `wynik ponad 10 tys.`: wskaż w briefie, że ten wynik idzie do pliku, a do rozmowy tylko `grep` albo `tail`;
  - `czekanie ponad 5 tur`: przypomnij jedno wywołanie czekania (`pnpm gates --wait`, jedna pętla `until`);
  - `pełny odczyt ponad 2 razy`: plik z flagi daj w briefie jako wycinek albo jako mapę kodu.
- Miara E1 po ok. 20 agentach: `pnpm kontekst --ostatnie 20` daje mediany na typ i liczbę flag. Porównaj je z tabelą „Faza startu” w ADR-0121.
