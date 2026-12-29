Pod `?look=full` (albo `?look=okna`) trzy okna Neon Koi są akwarium z karpiami, a nad nimi wisi szyld NEON KOI z różowych rurek na fali z łusek („fala”, wybór użytkownika). Porcja P4 z ADR-0143; rzeźba karpia, hologram i patronka idą osobno.

**W zwykłej grze** zmienia się miejsce, bo leży w danych gry:
- stara tablica NEON KOI wisi nad oknami i ma 7 × 0,72 m zamiast 6 × 1,2 m; jej różowa plama na chodniku zostaje, gdzie była,
- tablica BANK POWSZEDNI jest 3,5 m dalej, nad oknem banku,
- głośnik radia baru podniósł się z 2,12 na 4,38 m: z 2 m głośność 0,88 zamiast 1,00, z 4 m 0,58 zamiast 0,71.

**Pod `?look=full`**, z `elewacje` i bez
- W każdym z trzech okien płynie siedem karpi, w pauzie stoją. Bank ma zwykłe okno.
- Turkus okien i różowa poświata szyldu leżą na mokrym bruku; na `low` turkus bez wzmocnienia.
- Światło rurek z przyszłym karpiem: 1,90% ściany przy limicie 2%.

**Telefon (`low`) z `elewacje`:** poręcz balkonu bez wierzchu (3 cm), fronty znów poniżej 2500 trójkątów.

**Dowód:** `koi-pond.test.ts` (także na siatce, którą rysuje miasto), `koi-sign.test.ts`, mutacje `docs/mutacje/koi-witryna.json`. Migawki `reference-m0` i `nadbudowy-2077` odświeżone: wobec gry z main różnią się szyldem i tablicą banku, a `nadbudowy-2077` także różowym blaskiem na parasolu, który zasłania tam szyld, oraz chwilą ekranów i lampionów. Dawne pliki nie miały też wcześniejszych zmian main (ciepłe światło na bruku, ręka postaci, tynk).

**Nie sprawdzono:** telefonu, prawdziwej karty graficznej i kosztu akwarium wobec main.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
