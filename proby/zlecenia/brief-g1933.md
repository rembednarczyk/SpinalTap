# Glitche G-1933 (S2) i G-1934 (S3): wsiadanie do auta w trakcie podciągania i z drabiny (sim)
Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md (przeczytaj najpierw). Umiejętność glitch-triage. Baza origin/main; zanotuj sha.
Źródło: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/audyt-ruch-swiat/raport.md, R1 i R2, sondy obok w sondy/.
1. boarded() (packages/sim/src/systems/vehicle-system.ts) nie kasuje player.mantle ani player.climb. Podciąganie czeka zamrożone przez jazdę i po wysiadce cofa Seki na miejsce sprzed jazdy; wspinanie zostawia ją bez chodzenia, gdy drabina się odładowała. Kasuj oba tak jak metro-ride.ts:28 i sprawdź drugi stan tej klasy: ladder-off, fall, dash, crouch, niesione ciało.
2. ladder-system.ts:194: `if (all.length === 0) return;` stoi przed obsługą p.climb, więc zejście z odładowanej drabiny się nie wykonuje. Popraw kolejność.
3. Zapis i wczytanie w trakcie: stan po wczytaniu zapisu zrobionego w aucie po takim wsiadaniu też ma być czysty.
4. Strażnik klasy: test, który dla każdego sposobu wsiadania (własne auto, włamanie, kradzież z ruchu, radiowóz, metro) sprawdza, że żaden stan ruchu pieszego nie przeżywa wsiadania.
Kolizje: G-1873 (police-call-system, persistence), ADR-0133 P2b2 (traffic-*.ts, driver-profile.ts). Nie dotykaj tych plików.
Dowód: `pnpm dowod`; mutacje docs/mutacje/g1933.json (`pnpm mutate`). Złoty hash: jeśli się zmieni, opisz przyczynę, sam nie zmieniasz. Bramki: `pnpm gates` (VITEST_MAX_WORKERS=2, z korzenia worktree, ≥ 3500 s); nowy worktree: najpierw `pnpm install --offline --frozen-lockfile`. Nie kończ, dopóki każda bramka nie da wyniku. changelog.d/ (gracz to widzi). Tylko nowe commity, bez pusha, nie edytuj rejestru. Po pracy zmiana idzie do weryfikatora.
Raport do 1500 znaków też w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1933-raport.md.
