Naprawia: G-2149

Hina, Nao i część przechodniów noszą miękki plecak z klapą w plecionkę zamiast sztywnego pudełka. Plecak leży na kościach postaci, więc pochyla się z plecami. Rzuca cień, zanika z postacią i świeci w skanerze.

- Cztery kroje (dziecko, civilian, ganger, kaito), cztery wersje odległości: zmiana co 14, 32 i 63 m. Generator: `tools/blender/garments/plecak`.
- Kolory: doszły koniak dla mieszkańców i grafitowy dla Nao, Hina ma wiśniowy. Reszta wyglądu nikogo się nie zmienia. Przechodnie z plecakiem mogą mieć inny kolor niż dotąd.
- Przechodnie na ciele z `mori.vrm` nie mają już plecaka (rękaw wchodził w niego przy skręcie). Uzbrojeni bez zmian.

**Dopasowanie** (`backpack-fit.test.ts`; stanie, chód, bieg, kucanie; pięć osób): w ubraniu do 1 mm, od pleców do 15,1 mm.

**Koszt** (640×360, GitHub bez karty graficznej, 24 osoby, w tym 10 z plecakiem; `/tmp/claude-0/s/999399459739/scratchpad/plecak-koszt1`):
- jedno rysowanie więcej na plecak: to jego cień, którego pudełko nie miało (high 1107 → 1117);
- trójkąty high 6,53 → 6,61 mln, low 2,21 → 2,26 mln;
- mediana klatki high +0,4%, low +2,2%; czas skryptu nie wzrósł;
- obrazy na karcie +1,4 MB, plik do pobrania 0,77 MB, start gry bez różnicy ponad szum.

**Dowód:** `docs/mutacje/plecak-gra.json`, 83/83 zgodne (`/tmp/claude-0/s/999399459739/scratchpad/plecak-gra-mut2/mutate.txt`), progi 14, 32 i 63 m z obu stron. Wygląd obsady, przechodniów i 300 osób tłumu, poza kolorem plecaka, równy kodowi sprzed zmiany (`model-variants.test.ts`).

**Nie sprawdzono:** prawdziwego telefonu, czasu klatki na karcie graficznej, siadu i padania w teście dopasowania (tylko na zdjęciach z etapu obrazu).
