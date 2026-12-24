## Co
Dalsze pozycje przeglądu testów na krawędzi ziarna (`docs/plany/przeglad-ziaren-30-11.md`, decyzja użytkownika 30.11: test z progiem liczy kilka ziaren). Progi bez zmian, nowych glitchy nie ma.

- **`gun-tactic` „pressure” (punkt 5):** wcześniej jedno ziarno 5 i zapas 2 strzałów oraz 1 uniku. Na ziarnach 2–9 sąsiednie poziomy trudności różnią się czasem o 1 strzał. Teraz test liczy sumę ziaren 5–7 (strzały 50/55/61, uniki 25/32/36). Każde okno trzech kolejnych ziaren ma zapas co najmniej 3 strzałów i 4 uników. Każdy przebieg to osobny test, ok. 1,1–1,5 s.
- **`combat-pace` (punkt 11):** z 18 przypadków na ziarnach 1–10 jeden wypada z pasma (W-3, hebi_enforcer, Hard, ziarno 6: 10,43 s przy dolnej granicy 11 s). Teraz test liczy medianę ziaren 1–3 w tych samych pasmach. Stary test na ziarnach 5–7 pada, nowy przechodzi, a mediana każdego okna trzech kolejnych ziaren mieści się w pasmach.
- **`traffic-leader` (punkt 8):** tylko pomiar, test bez zmian. Zapas jest duży na ziarnach 1–11.
- **Postęp** dopisany w przeglądzie i w backlogu. Zostaje punkt 7 (Ruska i Mełgiewska, czeka na decyzję użytkownika) i punkty 14–17 (scenariusze bez progu do przestawienia).

Typecheck, lint, depcheck i `test:related` zielone. Zmiana dotyczy tylko testów.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
