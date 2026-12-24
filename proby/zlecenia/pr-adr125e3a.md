## Co

ADR-0125 etap 3, część 1 (walka wręcz):
- pięści w kadrze FPP: w walce oba ręce w kadrze, osobny ruch na cios (lewy prosty, prawy prosty, prawy sierpowy), garda przed twarzą; decyzja użytkownika 17.12 „razem z etapem 3”;
- obrót w gardzie z klipu Pivot (powyżej 0,5 rad/s, faza z kątem obrotu);
- parowanie pięściami z klipu Outward Block zamiast odruchu trafienia.

Symulacja i zapis bez zmian, złote hashe bez zmian. Tablica klipów +22 KB. Etap 3b (cios kończący, powalenie i wstawanie, obezwładnienie, parowanie w FPP) osobnym PR-em.

## Sprawdzone

- `pnpm gates` zielone (test:related ponowione po wolnym `vi.waitFor` przy obciążeniu).
- Dowody: `fpp-fists`, Pivot i `fist-parry` padają bez zmiany, przechodzą z nią.
- Lokalne e2e nie wystartowało gry przy obciążeniu maszyny (baza tak samo); zrzuty FPP z `fpp-hands.spec.ts` da CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
