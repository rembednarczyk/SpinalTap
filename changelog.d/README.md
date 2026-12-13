# Wpisy do dziennika zmian

Każdy PR z funkcją albo poprawką widoczną w grze dodaje tu **własny plik** zamiast edytować `CHANGELOG.md`. Dzięki temu PR-y nie mają konfliktów w dzienniku i nie restartują przez to CI.

- Nazwa: `<data>-<krótki-opis>.md`, np. `2026-11-01-szyldy-lokali.md`.
- Treść: jedna linia po polsku, bez myślnika na początku, z numerem glitcha albo ADR-u, np. `Szyldy lokali z nazwami 2077 (ADR-0064 etap 4).`
- Plik tworzysz poleceniem `pnpm changelog:nowy <krótki-opis> "<linia>" [--typ feat|fix|perf]` (`tools/changelog/nowy.mjs`, ADR-0122 P16): data dzisiejsza w nazwie, linia sprawdzona (jedna linia od wielkiej litery, bez myślnika na początku i bez myślnika em, 20 do 400 znaków, numer w nawiasie, kropka na końcu). Kod 2 to zła linia z powodem na stderr, kod 3 to plik o tej nazwie już istnieje; ścieżka nowego pliku na stdout.
- `pnpm changelog --zwin` (`tools/changelog/changelog.mjs`; bez `--zwin` tylko wypisuje użycie, kod 2) przenosi wpisy do sekcji „Nieopublikowane” w `CHANGELOG.md`, pod datą z nazwy pliku, i usuwa pliki. Robi to orkiestrator na `main` po scaleniu kilku PR-ów, jednym commitem.
