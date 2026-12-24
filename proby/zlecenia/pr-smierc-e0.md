## Co
ADR-0119 E0: renderer trzyma zwłoki, które zostają w symulacji. Warunek E1 (bez niego każda śmierć z bytem pokazałaby pozę ogłuszenia zamiast upadku z klipu ADR-0090 i ragdolla ADR-0118).

## Zmiany
- core/sim: `Transform.dead` w porcie; `RenderSync` wysyła je z `downed.dead` obok `unconscious`; test `render-dead`.
- engine: `CharacterDeaths` trzyma zwłoki w ich widokach: stojący widok z `dead` pada z klipu kierunku trafienia albo potrącony leży na ragdollu, potem rig zostaje w ostatniej pozie bez zapadania i bez `despawn`, dopóki widok istnieje; test `corpse-hold` (NullEngine).
- engine: `DEATH_CARRY` 0,5 m ogranicza przesunięcie bioder w klipie śmierci.
- ADR-0119 „Wykonanie E0”, `changelog.d/`.

## Liczby (biodra od bytu na końcu klipu)
„Death” 1,107 → 0,500 m; „Death From The Back” 1,137 → 0,500 m; strzał w głowę 0,384 m bez zmian; ragdoll potrąconego 0,015 m.

## Dowód
Cztery pliki źródłowe z origin/main: 5 nowych testów pada; ze zmianą przechodzą (najdłuższy 1,7 s).

## Bramki
typecheck, lint, depcheck, build, test:related (552), code-health, engine/sim/app 839 plików 6002 testy, hashes:check zgodne (złoty hash i `SAVE_SCHEMA_VERSION` bez zmian; `dead` nie trafia do zapisu).

## Widoczne dla gracza
Upadek krótszy (stopy przesuwają się ok. 0,6 m do przodu); zwłoki z obezwładnienia po wczytaniu leżą w klipie „Death” zamiast w pozie ogłuszenia.

## Czego nie sprawdzono
Przeglądarka, migawka NPR (scena bez zwłok; zrobi CI), telefon, wygląd modeli w trzymanej pozie.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
