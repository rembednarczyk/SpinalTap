Dwie poprawki po weryfikacji #1334 (ADR-0114 E1b).

## a) Test równoważności odsiewu
`packages/sim/test/content-culling-near.test.ts` porównuje siatki `nearGame` (część `clearOfGame`), `byLane` (pasy ruchu w `fits`) i `byParkedCar` z pełnym przeglądem.
- Sondy stoją przy elementach mapy w odległości 0,5, 0,95 i 1,05 progu. Te same sondy są też przesunięte na krawędzie komórek 16 m.
- Pady: 0, 2,5, -0,5 i -2,5. Test pilnuje też, żeby wśród sond były odpowiedzi „blisko” i „daleko”.
- Sondy mutacyjne: zapytanie zmniejszone do d/3 osobno w każdej siatce (prostokąty, postacie, drogi, pasy, auta) daje czerwony test. Wcześniej taka mutacja przechodziła wszystkie testy, łącznie ze skanem.
- Logika bez zmian: skróty 12 struktur miasta są identyczne, złoty hash bez zmian.

## b) Szyby hologramu Fary za ekranem ładowania (ADR-0057)
- Przy pierwszym zapaleniu hologramu leniwe `FARA_HOLO_FACETS` i `FARA_HOLO_INNER` liczyły się w tej samej klatce, ok. 37 ms (pomiar weryfikatora).
- Teraz liczy je etap `city` ekranu ładowania: `StartPrep.content` → `prepareMapContent`.
- Test `content-prep` sprawdza, że przed `prepare` tablice nie są policzone, a po nim są. Bez podpięcia w `RendererLoading` test pada.

## Bramki u autora
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck` i `pnpm build` zielone.
- Testy sim, engine, glitch-scan, code-health i i18n-scan: 5639 testów zielonych.
- Testy app: 700 testów zielonych.
- e2e nie puszczane: zmiana w engine to tylko wywołanie w ładowaniu, bez rysowania.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
