## Co

ADR-0121 (status: proponowany): ograniczenie kontekstu agentów i głównej sesji, oparte na Interpretable Context Methodology (Van Clief i McDermott, arXiv:2603.16021) i na pomiarze z transkryptów sesji.

Zmiana tylko w dokumentacji: `docs/adr/0121-kontekst-agentow-i-sesji.md` i wiersz w `docs/adr/README.md`. Bez wdrożenia.

## Pomiar (agenci 9.12 do 12.12, 189 agentów, plus główna sesja)

- 3018 mln tokenów: agenci 75%, główna sesja 25%.
- Kontekst czytany przed pierwszą pracą agenta (mediana 35 do 82 tys. tokenów zależnie od roli) jest niesiony przez dalsze tury i daje 23 do 33% tokenów agenta.
- Rejestry (glitches, backlog, topografia, decyzje) to tylko 0,8% tokenów agentów; najwięcej kosztuje kod sim, scratchpad, bramki i git.
- CLAUDE.md w każdej turze: 3,3% wszystkich tokenów.
- Raporty agentów: 6,4% głównej sesji (mediana 4,8 tys. znaków).

## Propozycje (każda osobnym PR-em, po decyzji użytkownika)

- Kontrakty wejść i budżety startu w definicjach agentów, limit raportu.
- Sonda kontekstu `tools/kontekst`.
- Pilot mapy systemu dla kontaktu nadwozia (ADR-0120).
- CLAUDE.md do 4 KB.
- Generowany indeks rejestrów.

Dziewięć pytań do użytkownika z rekomendacjami na końcu ADR-u.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
