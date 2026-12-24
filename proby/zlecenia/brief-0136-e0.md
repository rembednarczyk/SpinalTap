# ADR-0136 etap 0: pomiar potrąceń i bramka (QA, packages/sim/test/audit)
Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md (przeczytaj najpierw). Źródło: docs/adr/0136-auta-potracaja-seki.md, sekcje „Etapy” (wiersz 0), „Bramka etapu 0”, §1, §2, §5 i §6. Gałąź test/adr0136-etap0 od świeżego origin/main; zanotuj sha.
Zrób:
1. packages/sim/test/audit/player-strike.audit.ts: sonda z punktami 1 do 5 bramki, ziarna 3, 5 i 9, mediana. Obejrzyj wzorce w packages/sim/test/audit/ i użyj ich konfiguracji. Sonda tylko odczytuje: prędkość uderzenia liczy tak, jak §1.3 (widoczny ruch, nigdy ponad prędkość własną), w chwili zachodzenia obrysów. Kod gry w packages/sim/src bez zmian.
2. Sonda ma działać też później, z włączoną funkcją (etap 15), i dać się puścić po scaleniu feat/adr0133-p2b2, która zmienia objazd graczki. Zapisz w nagłówku pliku komendę i czas przebiegu.
3. Sprawdzian samej sondy: scena, w której uderzenie jest pewne i ma znaną prędkość (auto 50 km/h, Seki wchodzi 2 m przed nim), oraz scena bez uderzenia. Bez tego zero w wynikach nic nie znaczy.
4. Wyniki do tabeli w ADR-0136 (mediana, zakres, liczba prób, sha), z jednym zdaniem przy każdym punkcie: bramka spełniona albo nie. Nie zmieniaj reguł ani progów w ADR-ze. Jeśli wynik nie mieści się w bramce, napisz to wprost.
5. Punkt 3 (jak często radiowozy trafiają ją w pościgu) idzie do użytkownika: podaj liczby i dwa zdania zwykłym językiem do przekazania, bez rekomendacji w samym ADR-ze.
Sonda nie wchodzi do zwykłego zestawu testów (sprawdź, że vitest jej nie zbiera). Maszyna obciążona innymi agentami: jeden przebieg naraz, VITEST_MAX_WORKERS=2, długie przebiegi dziel na punkty.
Kolizje: feat/adr0133-p2b2 (traffic-*.ts), #2010 (deal-damage), #2012 (focus). Nie zmieniasz src, więc konflikt możliwy tylko w ADR-0136.
Bramki: `pnpm gates` (VITEST_MAX_WORKERS=2, z korzenia worktree, timeout ≥ 3500 s, w tle); nowy worktree: najpierw `pnpm install --offline --frozen-lockfile`. Nie kończ, dopóki każda bramka nie da wyniku. Małe commity, bez pusha, bez changelogu, nie edytuj rejestru.
Raport do 1500 znaków też w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0136-e0-raport.md.
