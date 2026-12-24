# G-2015: czarne plamy na hełmie
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Rejestr: docs/glitches.md (tylko odczyt).
Gotowa łatka: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/talia-3/helm_po.diff (nowy plik renderer/hair-under.ts, zmiany w garment-addons.ts i garment-dress.ts). Przejrzyj ją krytycznie, nie zakładaj, że jest dobra.
Zrób:
1. Test, który pada bez poprawki: włosy modelu nad brzegiem hełmu nie są rysowane, po zdjęciu hełmu wracają te same siatki, wymiana modelu (dropModel) i zniknięcie postaci nie zostawiają siatek ani materiałów.
2. Sprawdź Seki dzisiejszą, Kaito i jedną postać z długimi włosami: hełm w staniu, biegu i kucaniu, 8 kątów. Sprawdź koszt: jedno założenie hełmu w ms i pamięć kopii siatki włosów.
3. Sprawdź, czy inne nakrycia głowy i kaptury się nie zmieniły.
4. Mutacje: brak cofnięcia po zdjęciu, cięcie 2 cm za wysoko i za nisko, brak zwolnienia siatki.
Kolizje: garment-dress.ts dotyka też ADR-0142; zmiana ma być mała. Arkusz przed i po: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g2015/ark.png. Raport do 1500 znaków, treść PR w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-g2015.md, plik w changelog.d.

Uzupełnienie 23:40: łatka powstała na modelach próbnych Seki, a tu dotyczy tylko dzisiejszych plików z main. Pracujesz w worktree od świeżego origin/main, najpierw `pnpm install --offline --frozen-lockfile`. Kod w packages/engine; commity bez pusha, stopka w stopka.txt obok tego pliku. Wygląd NPR: migawki tylko, jeśli hełm jest na którejś; obejrzyj każdą zmienioną. Bramki: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 timeout 3500 pnpm gates` w tle, po sprawdzeniu, że nikt nie liczy pełnego typechecku. Nie kończ, dopóki każda bramka nie da wyniku.
Worktree `palce` (G-2017) zmienia w tym czasie pliki palców w engine/src/renderer; nie dotykaj ich.
Obejrzyj arkusz sam i napisz jednym zdaniem, co na nim jest nadal złe.
