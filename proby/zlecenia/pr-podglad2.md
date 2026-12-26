`pnpm podglad` (narzędzie do zdjęć gry, gracz nic nie widzi).

**Co się działo.** 26.12 otwarta gra padła w piątym zleceniu autora farby („Target crashed”). Dziennik systemu: grupa procesów doszła do wspólnego limitu pamięci maszyny (ok. 14 GB), a system zamknął największy program, czyli przeglądarkę podglądu.

**Zmiany**
- Podmiana shadera zwalnia program, który zastępuje, a materiał pytający o pierwszy tekst dostaje program już podmieniony. Dotąd w siedmiu podmianach z 17 programów robiło się 24 (pamięć 4,9 → 5,0 GB). To porządek, a nie przyczyna awarii.
- Gdy strona padnie w trakcie zlecenia, podgląd sam otwiera grę od nowa i kończy zdjęcia.

**Sprawdzone**
- Osiem podmian w prawdziwej grze: stale 17 programów.
- Przeglądarka zamknięta celowo po pierwszym z dwóch zdjęć: nowy start, drugie zdjęcie gotowe, kod 0.
- 7 nowych testów w `tools/zdjecia/test/podglad.test.ts` (28 razem).

**Nie zmienione:** limit pamięci maszyny. Przy dwóch ciężkich pracach naraz podgląd dalej może zostać zamknięty, tylko teraz kosztuje to ok. 80 s.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
