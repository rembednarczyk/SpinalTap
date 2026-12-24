# feat(app,ui): tekstury postaci do wyboru w ustawieniach, zwykłe albo lżejsze (ADR-0076)

Życzenie użytkownika z 23.12. Lżejsze tekstury (KTX2) działały dotąd tylko za `?tekstury=ktx2`.

## Co się zmienia
- **Ustawienia, „Tekstury postaci”** obok jakości grafiki: Zwykłe (domyślne) albo Lżejsze. Zmiana działa po przeładowaniu, a uwaga o przeładowaniu mówi o obu ustawieniach. Schemat zapisu gry i `SETTINGS_REV` bez zmian.
- **Adres ma pierwszeństwo:** `?tekstury=ktx2` włącza lżejsze, `?tekstury=zwykle` je wyłącza. `?tlum=` bez `tekstury` bierze zwykłe, żeby pomiary dało się porównać. Tekstury z adresu nie nadpisują zapisanego wyboru gracza.
- **Podgląd postaci w menu** bierze te same pliki co gra, jednym pobraniem. Druga kopia w karcie zostaje (G-2041).
- Brak wsparcia albo pliku nadal daje zwykłe tekstury i wpis w konsoli.

`main.tsx` oddał obsadę do `boot-cast.ts` (linie modułu 164 → 154), a pola grafiki wyszły z `SettingsVm` do `GraphicsSettingsVm` (47 → 43 pola); baza god-measures spada.

## Testy
- `packages/app/test/character-textures.test.ts` uruchamia sam `main.tsx` na silniku, który tylko słucha: widzi, które pliki dostaje gra, co pokazuje panel i co trafia do zapisu.
- `packages/ui/test/character-textures.test.tsx`: miejsce w panelu, wybór w obie strony, pad, teksty en i pl.
- `packages/engine/test/model-ktx2.test.ts`: podgląd bierze plik KTX2 pobrany przez grę.
- `e2e/graphics-toggles.spec.ts`: dotyk i układ na 667 × 375.
- Mutacje: `docs/mutacje/tekstury-ustawienia.json`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
