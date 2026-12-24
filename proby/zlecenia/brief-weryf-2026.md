# Weryfikacja PR #2026 (ADR-0132 E2b)
Worktree autora: /home/user/SpinalTap/.claude/worktrees/agent-a4cb1566975b78425 (tylko odczyt; własne kopie w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/weryf-2026). Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Raport autora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0132-e2b-raport.md (twierdzenia do sprawdzenia).
Zakres: silnik (packages/engine: model-rig.ts, character-models.ts, face.ts, character-views.ts, character-inspect.ts) i narzędzie tools/character-preview.
Sprawdź:
1. Odrzucenie szkieletu: test pada bez zmiany i przechodzi z nią. Każdy plik postaci, jaki gra dziś zakłada (manifest, warianty dzieci i tła, skale), nadal jest przyjmowany: przejdź WSZYSTKIE pliki .vrm/.glb z manifestu, także przy skali najmniejszych dzieci, i podaj najkrótszy odcinek obok progu 3 cm. Czy pomiar kości przed ustawieniem skali/rodzica może dać zero dla dobrego pliku?
2. Koszt: skeletonProblem liczy macierze przy zakładaniu; czy woła się raz na model, a nie co klatkę.
3. FaceRig.hold: domyślnie bez wpływu na grę. Czy kod podglądu nie trafia do paczki gry (pnpm build jest w CI; sprawdź importy i export w index.ts).
4. Raport: jeden własny przebieg `pnpm podglad:postac` na innym pliku niż autor (np. civilian) i ręczne sprawdzenie dwóch liczb.
5. Progi w obie strony: dwie losowe mutacje z docs/mutacje/adr0132-e2b.json.
Maszyna jest obciążona: VITEST_MAX_WORKERS=2, jedna przeglądarka naraz, bez pełnych bramek (CI PR-a #2026 je robi). Limit ok. 15 min. Werdykt PRZYJĘTE albo NIE PRZYJĘTE, raport do 1500 znaków.
