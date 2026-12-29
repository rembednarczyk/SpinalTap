Naprawia: G-2149

Hina, Nao i część przechodniów noszą miękki plecak z klapą w plecionkę zamiast sztywnego pudełka. Plecak leży na kościach postaci, więc pochyla się z plecami. Rzuca cień, zanika z postacią i świeci w skanerze.

- Cztery kroje (dziecko, civilian, ganger, kaito), cztery wersje odległości: zmiana co 14, 32 i 63 m.
- Kolory: doszły koniak dla mieszkańców i grafitowy dla Nao, Hina ma wiśniowy. Reszta wyglądu nikogo się nie zmienia (`model-variants.test.ts`). Przechodnie z plecakiem mogą mieć inny kolor niż dotąd.
- Przechodnie na ciele z `mori.vrm` nie mają już plecaka (rękaw wchodził w niego przy skręcie). Uzbrojeni bez zmian.

**Dopasowanie** (`backpack-fit.test.ts`; stanie, chód, bieg 4,2 m/s, kucanie; pięć osób, po trzy klatki na ruch): w ubraniu do 1 mm, od pleców do 15,2 mm (limity 3 i 20 mm).

**Koszt** (640×360, GitHub bez karty graficznej, 24 osoby, w tym 10 z plecakiem):
- jedno rysowanie więcej na plecak: to jego cień, którego pudełko nie miało (high 1107 → 1117);
- trójkąty high 6,53 → 6,61 mln, low 2,21 → 2,26 mln; mediana klatki +0,4% i +2,2%;
- obrazy na karcie +1,4 MB, plik do pobrania 0,77 MB, start gry bez różnicy ponad szum.

**Dowód:** `docs/mutacje/plecak-gra.json`, 86 mutacji: 83/83 zgodne, po dopisaniu testów obrazka, koloru i powrotu z KTX2 trzy nowe i jedna powtórzona 4/4. Progi 14, 32 i 63 m z obu stron.

**Nie sprawdzono:** szybszego biegu w teście (w pomiarze przy 5,2-7 m/s pojedyncze klatki z odstępem 26-42 mm), prawdziwego telefonu, czasu klatki na karcie graficznej, siadu i padania w teście dopasowania (tylko na zdjęciach z etapu obrazu).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
