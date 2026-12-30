**Zmiana:** `pnpm mutate` i `pnpm dowod` nie piszą już „przechodzi”, gdy bieg testów został ucięty (G-2221). Przy `--bail=1` dwa testy padające naraz każą Vitestowi przerwać dwa razy, drugie przerwanie jest siłowe i raport ma zero wykonanych testów z `success: true`. Na małym wzorcu zdarzyło się to w 6 z 20 biegów. Teraz taki bieg to „brak-testów” albo „błąd”, a mutacja idzie drugi raz bez `--bail`. To samo w `--ci`.

**Także:**
- odcisk generatora muralu patronki, obu obrazów i listy świecących linii w `raport.json`, sprawdzany bez Blendera (G-2220);
- test, że podmiana pliku na dysku omija pamięć modułów Vitesta, i opis wyjątku dla wtyczek (G-2219).

**Sprawdzone:** 82 testy narzędzi, `pnpm gates`; trzy testy, które w bramkach przekroczyły czas na przeciążonej maszynie, przeszły osobno.

**Bez zmian:** gra, złote wartości, progi. G-2111 i G-2243 zostają na później.


🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
