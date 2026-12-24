Odblokowanie main: testy aut po E1 ADR-0120 (#1681) przekraczają limit 20 s i próg kontroli „Unit test time”. Ten PR przyspiesza przejście bryły i kontakty nadwozia; wynik symulacji jest identyczny co do bitu.

## Zmiany
- `CarGround.highestIn(…, need)`: granica, która już sięga `need`, wraca od razu (`driveHighestIn`, `GroundBound`).
- `descend` po gotowej liście węzłów (`Level.nodes`), `meeting` po gotowych parach (`Level.pairs`).
- `groundContacts`: tani `clear` grupy, filtr INSIDE przed `wayOut`; `pointAt` w `frame.ts` (bitowo równe `add(pos, toWorld(q, v))`).
- `pushOut` czyta narożniki tylko blisko limitu korekty.
- Mniej alokacji w `chunk-index.ts`, `ground-bound.ts`, `surfaces.ts`.
- Testy-strażnicy skrótów: `car-ground-bound`, `vehicle-block-pair`, nowy `vehicle-frame`. Karty `docs/mapa/auta` zaktualizowane.

## Dowód (autor)
- `pnpm bench:ab origin/main HEAD` (8 par): pole bloczków −29,9%, patrol W-3 −30,1%, zjazd z uskoku −37,1%, grzbiet ze ścianą −34,0%; cztery pliki na jednym workerze 80,2 → 52,0 s.
- `car:probe all --ref origin/main`: 0 przebiegów zmienionych co do bitu, 0 regresji. Złote hashe, migawki i budżety bez zmian.
- Mutacje 6/6 padają (po commicie ze strażnikami).
- `pnpm gates --skip test:rerun --pkgs sim` zielone.

Bez zmian limitów, wyjątków `tools/test-time` i liczby workerów. Ostateczny wynik czasu daje kontrola „Unit test time” na tym PR.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
