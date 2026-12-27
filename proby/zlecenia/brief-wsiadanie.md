# Paczka glitchy: wsiadanie i jazda (G-1973, G-1974, G-1975) i siadanie w kinie (G-1976)
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/wsiadanie, gałąź fix/auto-wsiadanie z origin/main 3dc2928d0. Pełne wpisy: docs/glitches.md (grep po numerze; sprawdź numer wpisu o kinie). Praca LEKKA: tylko symulacja, bez przeglądarki.

- **G-1973 (S3):** zryw za kierownicą włącza `perks.iframes` (0,3 s nietykalności). Komenda zrywu w aucie, przy wsiadaniu i wysiadaniu nic nie robi i nie zużywa zasobu.
- **G-1974 (S3):** upadek z 12 m zabiera 80 punktów, a z klawiszem wsiadania 1,8 m nad ziemią 0. Wzorzec: w locie nie wsiada się (Seated/OnFoot jako stany gracza, „Game Programming Patterns”); sprawdź, czy próg „w locie” nie blokuje wsiadania na krawężniku, schodach, pochyłości i po małym zeskoku.
- **G-1975 (S3):** ostrze zamachuje się od drzwi do fotela i za kierownicą (4 zamachy w 2 s). Od naciśnięcia wsiadania do końca wysiadania żaden cios nie wychodzi; zamach zaczęty tuż przed wsiadaniem też się nie dokańcza trafieniem.
- **G-1976 (S4):** `sitDown` w cinema-seat.ts nie kasuje `mantle`, więc Seki siedzi 3,6 m od leżaka. Siadanie woła wspólną funkcję z on-foot.ts.

Szukaj wspólnej przyczyny (jedno miejsce, które mówi „jest zajęta: wsiada, jedzie, siedzi, wysiada”) i sprawdź tym samym resztę akcji w aucie: skok, wślizg, kucanie, chwyt, leczenie, quickhack, przeładowanie. Co jest dziś w aucie dozwolone celowo (np. radio, klakson, strzelanie z auta, hacki), zostaje; wątpliwości wypisz, nie zmieniaj. Klawisz naciśnięty w aucie nie może „odpalić się” zaraz po wyjściu.

## Dowód i warunki
1. Osobny commit na glitch, najpierw test, który pada. Testy z obu stron; mutacje w docs/mutacje/auto-wsiadanie.json, `--ci` (S/mutacje-ci.md).
2. Złoty hash determinizmu, police-unit-golden i traffic-golden mają zostać bez zmian; gdyby musiały się zmienić, zatrzymaj się i opisz. Zapis bez zmian.
3. Bramki: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`, raz, na końcu.
4. Opis PR: S/pr-wsiadanie.md, bez nagłówka z tytułem, pierwszy wiersz „Naprawia: G-1973, G-1974, G-1975, G-1976” (tylko to, co naprawione), stopka jak w S/pr-rece2.md; plik w changelog.d.

## Kolizje
Gałąź fix/arena-oslona-auto (zaraz wejdzie do main) zmieniła `placeSeat` w car-seat.ts i jedną linię `sitDown` w cinema-seat.ts (`player.yaw = player.prevYaw = …`): dotykaj ich możliwie mało i zostaw tę linię w spokoju. Rejestru nie edytujesz; znaleziska poboczne w raporcie.
