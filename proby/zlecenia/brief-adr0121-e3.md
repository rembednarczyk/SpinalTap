# Brief: ADR-0121 E3, pilot „System map” dla kontaktu nadwozia

Rola: feature-builder (dokumentacja + narzędzie w `tools/`). Gałąź `docs/adr0121-e3-mapa-auta` od `origin/main`. Raport do orkiestratora do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0121-e3-raport.md`.

## Cel
Karty System map w `docs/mapa/auta/`, generowany `_index.md` i test cytatów `plik:linia`. Karty mają być gotowe, zanim ruszy agent etapu E3 ADR-0120 (G-1225, koło na krawężniku). Mają mu dać obraz kontaktu nadwozia z ziemią bez czytania modułów po kolei: cel pilota to czytane na starcie do 30 tys. tokenów i czytanie kodu do 12% tokenów u agentów E3 i E4 ADR-0120.

## Wejścia
- `docs/adr/0121-kontekst-agentow-i-sesji.md`: sekcja „(d) Pilot «System map»” (linie ok. 252-263), „Wzorzec i różnice” (ok. 178-199) i wiersz E3 w „Etapach”. Reszty ADR-u nie czytaj.
- Wzorzec ICM (MIT): `/home/user/rindig/icm-architect/references/system-map.md` (124 linie, forma karty), `/home/user/rindig/icm-architect/scripts/index.py` i `scripts/quotes.py` (wzór generatora i testu cytatów), `LICENSE`.
- ADR-0120 kontakt nadwozia: `docs/adr/0120-*.md`, tylko sekcje decyzji i etapów (grep `^##`), żeby karty używały tych samych nazw.
- Kod: `packages/sim/src/world/vehicle/body-ground.ts`, `contact.ts`, `suspension.ts`, fragment `packages/sim/src/systems/movement-system.ts` z podkrokiem `driveCar` (grep, nie cały plik), `tools/car-probes/` (README i lista rodzin sond).
- Mapa kodu toru jako porównanie formy: `docs/tory/lublin-kod.md` (tylko nagłówki).
- Nie wczytuj: rejestrów w całości (glitche po ID grepem, np. G-1225, G-1235, G-1254), testów sim w całości, innych ADR-ów.

## Zakres
1. Karty obiektów (ok. 50 linii każda): `CarGround` i `highestIn`; `meeting` z poziomami podłogi i dachu; `groundContacts`; `solve` i `block`; `pushOut`; `bottomOut`; obrót na koła (`highCentred`, `bodyUnder`, `floorUnder`); rodziny `pnpm car:probe`. Karta procesu: podkrok `driveCar` (kolejność wywołań i dane między nimi). Jeśli symbol ma w kodzie inną nazwę albo nie istnieje, użyj prawdziwej i napisz to w raporcie.
2. Sekcje karty według ICM: jedno zdanie; powód kształtu; kształt z cytatami `plik:linia`; powiązania; „If you change this: Hits / Does not hit”; kto czyta i pisze; odsyłacz (ADR, glitche po ID). Frontmatter: `status: verified`, data, commit `origin/main`, z którego czytałeś kod. Treść po polsku, nagłówki ICM mogą zostać po angielsku.
3. Generator `_index.md` w `tools/mapa/` (Python stdlib, `python3 -I`, adnotacja licencji MIT ICM w nagłówku pliku) i skrypt `pnpm mapa:index`. Indeks nigdy ręcznie.
4. Test cytatów w `tools/mapa/test/` (vitest, projekt „shared”, `tools/*/test/**/*.test.ts`): dla każdego cytatu `plik:linia` w `docs/mapa/**` sprawdza, że symbol z cytatu stoi w tej linii, i że `_index.md` jest równy wynikowi generatora. Komunikat błędu mówi, którą kartę i cytat poprawić. Drugi przypadek na danych wzorcowych: przesunięta linia daje czerwony test (test pada przy usunięciu strażnika).
5. Odsyłacz do `docs/mapa/auta/_index.md` w `docs/agenci-kroki/kontekst.md` (jedna linia: autor zmiany w tym obszarze poprawia karty w swoim commicie `docs:`) i w definicji `.claude/agents/glitch-fixer.md` w sekcji „Wejścia” (jedna linia: przy fizyce aut zacznij od mapy). W ADR-0121 w „Etapach” pod E3 dopisz „Zrobione (12.12): …”.

## Uwagi
- Agent E1 ADR-0120 (G-1254) zmienia teraz `CarGround.highestIn` na osobnej gałęzi `fix/g1254-highestin` (niewypchniętej). Karty pisz według `origin/main`. Kto scali się drugi, poprawi cytaty; test to pokaże. W karcie `highestIn` dopisz w odsyłaczu, że G-1254 jest w naprawie.
- Cytaty dawaj do linii z deklaracją symbolu (funkcja, metoda, stała), nie do środka ciała, żeby test był stabilny.
- Wzorzec: ICM System map (Van Clief, McDermott, arXiv:2603.16021). Różnica od mapy kodu toru (ARCHITECTURE.md, Kladov 2021): cytaty linii i Hits / Does not hit. Opisz to krótko w `_index.md`.

## Zasady
- Tylko nowe commity, bez amend i reset. Conventional Commits po polsku ze stopką z `docs/agenci-zasady.md`. Nie pushujesz.
- Bez npx, używaj `pnpm exec`. Testy uruchamiaj z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree.
- Bramki: `pnpm gates --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0121-e3-gates` z pakietami dobranymi według `docs/agenci-kroki/bramki.md` (zmiana w tools i docs), czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Limit zakresu ok. 25 plików. Kod gry bez zmian. Bez `changelog.d`.
- Inny agent (E2 ADR-0121) robi teraz `tools/kontekst` i może dopisać do `docs/agenci-kroki/kontekst.md` oraz do `package.json`. Twoje zmiany w tych plikach trzymaj w jednym, małym miejscu (jedna linia w kroku, jeden skrypt w `package.json`), żeby scalenie było proste.
