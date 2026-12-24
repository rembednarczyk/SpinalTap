# Brief G-1220 (+ G-1217): wypchnięcia przez ścianę P-1 w Alchemii

Polecenie użytkownika 10.12 (pętla: kolejne poprawki z rejestru). Rejestr: `docs/glitches.md`, wpisy G-1220 (S3) i G-1217 (S4), rodzina G-1214. Kontekst: G-1205 (#1574) i G-1213/G-1218 (#1580) przebudowały lot i podłogę rzutu (`packages/sim/src/world/vehicle/strike.ts`, `strike-track.ts`, `drive-surface.ts`). Raporty w scratchpadzie: `g1205-raport.md`, `v1574-raport.md` (runda 2: G-1217), `g1213-raport.md` (znalezisko 2: G-1220), `v1580-raport.md`.

## Start
- Gałąź `fix/g1220-wypchniecie-przez-sciane` od `origin/main`.
- Najpierw G-1220: kolejne wypchnięcia z brył przesuwają ciało za wschodnią ścianę P-1 obok filaru (Alchemia ok. 434,40, zastane na main). Potem G-1217: ciało drga między pchnięciami dwóch sąsiednich brył przy ścianie P-1 (401,5,45 a5 50 km/h somersault) i kończy w obrysie bryły. Jeśli przyczyna jest wspólna, jedna poprawka z dwoma testami; jeśli różna, dwa commity. Jeden glitch na commit.
- Nie pushuj. Tylko nowe commity, bez amend/reset. Conventional Commits po polsku, stopka:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
- Testy z korzenia worktree, ciężkie przez `/home/user/bin/seki-heavy`. Bez `git stash`, `rm` z pełną ścieżką.

## Wymagania
- Najpierw test, który pada na main (mediana co najmniej trzech ziaren), dopisany do istniejącego pliku (np. `packages/sim/test/strike-ground-wall.test.ts` albo inny `strike-*`), bez nowego pliku testów (podział shardów CI).
- Wzorzec: rozwiązywanie penetracji z wielu brył (projekcja po najmniejszej osi, iteracyjny solver kontaktów, ciągła detekcja kolizji; Ericson „Real-Time Collision Detection” rozdz. 5, Catto „Iterative Dynamics”, Box2D). Opisz, czym się różnimy.
- Przegląd przed i po (Alchemia, W-3, metro) z miarą „spoczynek względem najwyższej bryły pod ciałem” i „po tej samej stronie ściany co start”: ciało w bryle, przejście przez ścianę, skok po szczycie lotu, wyrzut w bok ponad 3 m. Liczby w raporcie; żaden wskaźnik nie może się pogorszyć.
- Złoty hash bez zmian (jeśli się zmienia, zatrzymaj się i opisz).

## Bramki
typecheck, lint, depcheck, `pnpm test:related`, determinism (złoty hash), code-health, strike-*, `pnpm test:rerun sim` przez seki-heavy. Nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”. Zacommituj przed raportem.

## Raport
`/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1220-raport.md`: przyczyna, zmiana, wzorzec i różnice, test (pada bez, przechodzi z), przegląd przed i po, bramki z logami, znaleziska poboczne, polecenia rejestru (`g-status`). Odpowiedz krótko po polsku z commitami.
