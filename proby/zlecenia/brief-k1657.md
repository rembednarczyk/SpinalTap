# Brief: przegląd kuratora PR #1657 (ADR-0115 B3c7)

Rola: topography-curator. Gałąź `feat/mapa-kafle-b3c7`, head fdb52c62. Werdykt PRZYJĘTE albo NIE PRZYJĘTE, raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/k1657-raport.md`. Nie edytujesz kodu.

## Wejścia
- Diff: `git fetch origin feat/mapa-kafle-b3c7 && git diff origin/main...FETCH_HEAD -- docs/` oraz lista plików kodu (`--stat`).
- ADR-0115 „Wykonanie (B3c7)” (grep), T-311 grepem w `docs/topografia.md`, mapa kodu `docs/tory/lublin-kod.md` (diff).
- Weryfikator (PRZYJĘTE): `reach:equal` równe, `ring:edge` 0 braków, pierścień ten sam, kafle bez zmian (`tiles:measure`), stateHash sesji z GPS i bez równy w 3 punktach i 13 wczytaniach nad QUAY. Raport: `scratchpad/v1657-raport.md` (tylko w razie wątpliwości).

## Pytania autora
1. Czy GPS może dociągać kafle poza pierścieniem rysowania (2_1 i 3_1 przy QUAY, 4 kafle doków 9_0, 10_0, 9_1, 10_1)? Rysowane jest to samo.
2. Czy zgoda na osobny krok B3c7b (etykiety liczone przy imporcie: wypiek, `tables:check`, nowa warstwa albo port)?

## Uwaga weryfikatora do oceny
Test 13 zleceń nad QUAY porównuje null z null (ze wschodu nabrzeża nie ma drogi pieszo), więc opis w ADR i G-1262 („trasa równa całemu miastu”) jest mocniejszy niż ten dowód. Czy to odstępstwo topograficzne (brak przejścia pieszego, którego w Lublinie nie ma albo jest), czy tylko słabość testu?

## Zasady
Nie kończ, dopóki każde pytanie nie ma odpowiedzi, i nie kończ tury z „czekam na wynik”. Nowe odstępstwa jako gotowe polecenia `rej.py` w raporcie.
