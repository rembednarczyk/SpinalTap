# Ustawienie „Tekstury postaci”: zwykłe albo lżejsze (życzenie użytkownika z 23.12)
Zasady: brief-rules.md (ten sam katalog). Gałąź feat/tekstury-w-ustawieniach, worktree /home/user/SpinalTap/.claude/worktrees/tekstury-ustawienia od świeżego origin/main (git worktree add z /home/user/SpinalTap, potem `pnpm install --offline --frozen-lockfile`).
Stan: `?tekstury=ktx2` działa od #2047 (boot-params.ts `ktx2`, main.tsx ok. linii 112). Ustawienia: packages/app/src/settings.ts, settings-controller.ts, packages/ui/src/menus/settings-panel.tsx, i18n/{pl,en}.
Zrób:
1. Pole ustawień z dwiema wartościami, zwykłe (domyślne) i lżejsze, w sekcji grafiki obok jakości. Krótki opis: ten sam wygląd, mniej pamięci. Teksty pl i en.
2. Wybór działa po przeładowaniu, tą samą drogą co jakość (`needsReload`). Komunikat `settings.reload.note` mówi dziś tylko o jakości, popraw go tak, żeby był prawdziwy dla obu.
3. Adres ma pierwszeństwo przed ustawieniem: `?tekstury=ktx2` włącza lżejsze, dodaj `?tekstury=zwykle`, które je wyłącza. Adresy pomiarowe bez `tekstury` mają dawać zwykłe pliki, gdy jest `?tlum=`, żeby pomiary użytkownika były porównywalne.
4. Podgląd postaci w menu (preview.setModels) bierze te same pliki co gra, jeśli da się to zrobić małą zmianą (G-2041, druga kopia tekstur Seki). Jeśli nie, zostaw i opisz.
5. Zapas z #2047 zostaje: brak wsparcia albo pliku daje zwykłe tekstury bez błędu dla gracza.
Testy: stary zapis ustawień bez pola, zła wartość, pierwszeństwo adresu, needsReload w obie strony, panel ustawień (klawiatura, pad, dotyk; 667 × 375), podpięcie w main.tsx (dziś linii `boot.ktx2 ? …` nie pilnuje żaden test). docs/mutacje, changelog.d, dopisek w ADR-0076. Bez zmiany schematu zapisu gry i złotych hashy. Jeden zrzut panelu ustawień do $S/tekstury-ustawienia/panel.png.
Kolizje: feat/adr0143-pelna-moc zmienia boot-params.ts, main.tsx i boot-params.test.ts, więc zmiany w nich trzymaj małe.
Bramki: pnpm gates, VITEST_MAX_WORKERS=2, ≥ 3500 s. Nie kończ, dopóki każda bramka nie da wyniku. Bez pusha. Opis PR: $S/pr-tekstury-ustawienia.md, gdzie $S = /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad
