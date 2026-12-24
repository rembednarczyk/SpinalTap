Decyzja użytkownika 12.12 „Wdrażaj wszystkie 4 punkty”, zadanie OPT-1 (punkty 1, 3b i 4).

Co się powtarzało: autor puszczał osiem bramek z Definition of Done po jednej i czekał na nie turami `sleep; cat log`. W ostatnich 27 agentach sesji bramki i czekanie zajmowały 13–71 tur na autora (mediana ok. 34) i 20–50% jego tokenów.

Co zastępuje:
- `pnpm gates` (tools/gates) puszcza od najtańszej typecheck, lint, depcheck, code-health, test:related, test:rerun <pakiety>, hashes:check i build. Każda bramka pisze do własnego logu. Wynik to jedna tabela (bramka, kod, czas) i najwyżej 30 linii porażek: nazwy padniętych testów i pierwsze linie błędów.
- `--bg` startuje bieg w tle, a `--wait <katalog>` czeka w jednym wywołaniu.
- Ciężkie kroki idą przez seki-heavy, Vitest ma VITEST_MAX_WORKERS=2.
- Zasady agentów (docs/agenci-zasady.md, glitch-fixer, feature-builder, lublin-rozrost, change-verifier): bramki przez gates, czekanie jednym wywołaniem, ograniczony wynik poleceń, duże pliki czytane wycinkami, `tiles:measure` i mapa kodu toru Lublina.
- orchestrator.md: szablon briefu z warunkami przepisanymi z raportów, mapą kodu toru i twardym limitem ok. 25 plików.
- docs/decyzje.md: wpis decyzji.

Pomiar na `pnpm gates --pkgs sim` (2092 s pod obciążeniem): 5 tur i 2251 znaków wyniku. Te same polecenia puszczone ręcznie to co najmniej 8 tur i ok. 44 tys. znaków surowego wyjścia, bez pełnego logu Vitesta (200 tys.).

Wzorzec: fasada (GoF) nad poleceniami bramek, podsumowanie jak `turbo run` i `nx run-many`, czekanie jak „wait for job” (`gh run watch`, `kubectl wait`).

Bramki: `pnpm gates --pkgs gates` OK, 8 z 8. Kod gry i złote hashe bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
