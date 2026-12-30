# Narzędzia dowodu i testy generatora: fałszywe wyniki i brak strażników (G-2221, G-2219, G-2220, G-2243, G-2111)
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/narzedzia-mut, gałąź fix/narzedzia-mutacje od main 08ac4edee. Wpisy: docs/glitches.md (grep po numerze). Praca lekka: najwyżej jeden ciężki krok naraz, bez przeglądarki. Każdy glitch osobnym commitem z testem, który pada bez zmiany.

1. **G-2221 (najważniejsze).** `pnpm mutate` (tools/dowod/src/mutate.ts i sąsiednie) pisze „przechodzi”, gdy Vitest nie wykonał żadnego testu (numPassedTests 0) albo gdy test wziął stary moduł z pamięci. Ma rozróżniać: wykryta, przeżywa, brak wykonanych testów (osobny wynik i niezerowy kod wyjścia). Odtwórz na liście z plikiem packages/ui/src/credits/credits.ts i ustal prawdziwą przyczynę. To samo w `pnpm dowod` oraz w ścieżce `--ci`.
2. **G-2219.** Podmiana pliku a node_modules/.vitest-cache: ustal, czy klucz pamięci widzi podmienioną treść; wyłącz pamięć w `dowod` i `mutate` albo popraw klucz. Zmierz koszt czasu przed i po.
3. **G-2220.** Strażnik rozjazdu tools/blender/patronka/zrob.sh i mural-lines.generated.ts, wzór: odcisk opcji w raport.json z #2178. Bez Blendera w teście.
4. **G-2243.** test_built.py trwa minutę i kończy bazę mutacji wynikiem limit: rozbij albo podaj mu gotowy plik. Testy cząstkowe z wpisu tylko, jeśli mieszczą się bez przebudowy generatora; resztę wypisz w raporcie.
5. **G-2111.** Które z testów tools/blender/garments/test da się puścić w CI bez Blendera i w czasie do 5 s (scipy: sprawdź, czy da się go zastąpić numpy; nowej zależności w CI nie dodajesz bez podania jej kosztu w raporcie). Testy dziś czerwone (G-2157, G-2242) zostają poza CI, z powodem wpisanym w jednym miejscu, żadnego progu nie podnosisz.

Zakaz: zmiana workflow w .github bez opisania jej w raporcie; zmiana progów; edycja rejestru glitchy.
## Kolizje
`podesty`, `obsada`, `dostawcze`, `zdobienia` używają `pnpm mutate` i `pnpm dowod` ze swoich worktree, więc Twoje zmiany ich nie dotkną przed scaleniem. Nie ruszasz packages/engine ani packages/sim.
