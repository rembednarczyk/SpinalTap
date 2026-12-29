Pod `?look=full` (albo `?look=okna`) trzy okna Neon Koi są akwarium z karpiami, a nad nimi wisi szyld NEON KOI z różowych rurek na fali z łusek. To wersja „fala”, wybrana przez użytkownika. Porcja P4 z ADR-0143; rzeźba karpia, hologram i patronka idą osobno.

**W zwykłej grze** zmienia się miejsce, bo leży w danych gry:
- stara tablica NEON KOI wisi nad oknami i ma 7 × 0,72 m zamiast 6 × 1,2 m,
- tablica BANK POWSZEDNI jest 3,5 m dalej, nad oknem banku,
- głośnik radia baru podniósł się z szyldem z 2,12 na 4,38 m: z 2 m słychać go z głośnością 0,88 zamiast 1,00, z 4 m 0,58 zamiast 0,71, od 8 m prawie bez zmian.

**Pod `?look=full`**
- W każdym oknie płynie siedem karpi, w pauzie stoją. Od 120 m okno to płaska woda.
- Turkus okien odbija się w mokrym bruku nocą (0,17 pod środkowym oknem); `low` bez wzmocnienia.
- Litery: nasycenie z 10 m 0,25 nocą i 0,24 w dzień (pierwsza próba szyldu 0,37 i 0,31), kontrast do ściany z 40 m 1,59 i 3,32 (było 1,28 i 2,28). Cel nocny to 1,6; brakuje 0,01, bo pierwszeństwo dostał róż.
- Światło rurek z przyszłym karpiem: 1,90% ściany przy limicie 2%.

**Koszt:** czas klatki finiszu wobec stanu przed nim w granicach szumu (bez karty graficznej). Kosztu akwarium wobec main nie mierzono.

**Dowód:** `koi-pond.test.ts`, `koi-sign.test.ts`, mutacje `docs/mutacje/koi-witryna.json` 171 z 171. Obraz przyjęty w niezależnej ocenie (przed ostatnią poprawką koloru).

**Nie sprawdzono:** telefonu i prawdziwej karty graficznej; kształty rysunku akwarium nie mają własnych testów.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
