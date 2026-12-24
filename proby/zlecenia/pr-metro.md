Generator scen w wagonie metra, etap 1 (decyzja użytkownika 5.12, ADR-0117).

## Co się zmienia
- Głośnik zapowiada tylko przystanki trasy przejazdu w jej kierunku (dotąd padały stacje spoza trasy).
- Scenkę wybierają reguły do faktów przejazdu (trasa, czas, pora, pogoda, akt i flagi fabuły, reputacja, heat, zlecenie). Wygrywa najbardziej szczegółowa pasująca reguła, remis rozstrzyga ziarno gry i tick odjazdu. Okno 4 ostatnich scenek nie pozwala na powtórki; pamięć poza zapisem, schemat bez zmian.
- Linie rozłożone według czasu czytania (20 znaków/s, co najmniej 1 s); co się nie mieści, wypada.
- 10 dotychczasowych scenek dostało reguły (plotka o „dziewczynie z wraku” dopiero po `killed:hebi_courier`, ostatni pociąg tylko nocą).

## Wzorzec
Reguły do faktów (Elan Ruskin, Valve, GDC 2012, „AI-driven Dynamic Dialog through Fuzzy Pattern Matching”) i storylety (Emily Short, quality-based narrative). Różnice: reguły jako typowane dane TS obok ink, deterministyczny remis, kryterium `minRide`. Szczegóły w ADR-0117.

## Etap 2 (osobny PR)
Obsada wagonu z ról scenki, G-1119 (pasażerowie bez broni w pozie z bronią), nowe scenki do co najmniej 30. Plan w ADR-0117 §6–§7.

## Testy
Nowe testy core, narrative i app (pada 6 przy starych scenkach, 2 przy regułach bez warunków). Bramki autora: typecheck, lint, depcheck, build, 2569 testów core/narrative/app/ui, code-health, i18n-scan, hashes:check, złoty hash bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
