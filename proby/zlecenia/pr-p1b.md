Mrok dla kierunku „pełna moc”: ulica i partery jak na szkicu „mrok 1”, piętra, dachy i niebo jak na „mrok 2”. Całość jest za `?look=mrok` i w `?look=full`. Bez parametru gra się nie zmienia. Użytkownik obejrzał kadry z mrokiem i bez (25.12) i zostawił mrok; domyślny będzie dopiero, gdy światło neonów (P1d-2) odda ścianom barwę ze szkicu.

## Co widać
- **Noc:** światło tworzy wyspy tam, gdzie są lampy i witryny. Ulica zachowuje 0,78 światła nieba, piętra i dachy ok. 0,3. Pastelowe elewacje schodzą do średniego tonu z odcieniem dzielnicy, neony zostają w pełnym kolorze.
- Pali się 0,6 dzisiejszych okien. Co trzecie z nich jest zasłonięte, a 6% ma słabą lampę, która gaśnie powoli i płytko, nigdy cała ściana.
- **Mokra ulica:** kałuża jest ciemna i ma barwę dzielnicy, neony i lampy odbijają się w niej własnym kolorem.
- **Niebo:** chmury i niebo nad głową są ciemne, łuna leży tylko w wąskim pasie za dachami.
- **Dzień:** pochmurny i przygaszony, z ciemnymi szybami i bramami, nadal czytelny jako dzień.
- **Czytelność:** postać przed ciemnym tłem ma cienki obrys w barwie dzielnicy, ubranie zostaje w swoim kolorze. Zabytki i drzwi trzymają dzisiejsze światło i mocną kreskę. Wnętrza i podziemia zostają bez zmian. Przy miejscach pamięci i kultu żadna lampa nie miga.

## Jak to działa
- `npr/dusk-look.ts`: wszystkie stałe i GLSL. `npr/toon-dusk.ts`: jeden uniform `duskNow` na materiał i zegar lamp. Kod wchodzi do shadera tylko z definicją `DUSK`.
- `npr/painted-ink.ts`: drzwi i zabytki od 24 m mają w alfie sceny własny znak (0,925) i rysuje je mocna kreska. Obrys postaci rozjaśnia ten sam przebieg kreski, jednym uniformem `inkRim`.
- `renderer/dusk-roof.ts` i `dusk-calm.ts`: czy oko jest pod dachem albo pod ziemią i czy stoi przy miejscu pamięci.
- `landmarks/monument-light.ts` i `mapcity/door-light.ts` oznaczają wierzchołki zabytków i drzwi w istniejących atrybutach, tylko pod mrokiem.
- `toon-surface.ts` i `toon-moon-shadow.ts` wydzielone z `toon-shader.ts`, bo plik był przy limicie 500 linii.

## Pomiary
| Miara | Wynik |
| --- | --- |
| cień nocą w deszczu (cel 55–65%) | Rynek 59%, Kowalska 65%, Cyrulicza 62%; klinika 52%, deptak 53 i 68%, Grodzka 42%; ulice bez witryn i dachy 74–90% |
| kałuże bez lampy, jasność (bez mroku → po) | Cyrulicza 0,18 → 0,08, Działek 0,20 → 0,09, Kowalska 0,12 → 0,10, Rynek 0,14 → 0,10, Grodzka 0,21 → 0,14 |
| górne 12% kadru, mediana 0–255 (bez mroku → po) | klinika 33 → 15, deptak 21 → 9, Kowalska 12 → 5, dach nad deptakiem 11 → 5; wzór 3–12 |
| kontrast sylwetek z 15 m (dziś → po) | sześć z sześciu nie niższych: 0,087–0,099 → 0,106–0,120 |
| drzwi z 15 m, rama wobec ściany (dziś → po) | deptak 0,34 → 0,40, blok 0,39 → 0,46 |
| hełm Bramy z Szambelańskiej wobec gry bez parametru | −7% w deszczu i na sucho (limity 20 i 10%) |
| cień w dzień | w 6 z 6 kadrów nie mniejszy niż dziś |
| wywołania rysowania z mrokiem i bez | 85, 511 i 247, bez zmian |
| programy shaderów bez parametru | 0 różnych z 1534 układów, razem z niebem i kreską |

Arkusze (przed, po, wzór) i pełne tabele: `pm/mrok/raport.md` w katalogu roboczym sesji.

## Czego nie spełnia
- **Wyspy światła na każdej ulicy** (wymóg zamiast progu 8–12%, powód w ADR-0143): widoczne w kadrach ulic poza blokami, gdzie plama lampy na ziemi jest bardzo słaba.
- **Barwa ścian** na deptaku jest bardziej szara niż w szkicu „mrok 1”; oddaje ją etap P1d-2.
- **Cień** ulic bloków i widoków z dachów jest ciemniejszy niż 65%, bo niebo zeszło do poziomu wzoru.
- Hełm mierzony razem z domem z pierwszego planu daje −21%: gzyms i ściana sąsiada trzymają cienką kreskę z P1.

## Sprawdzone
- Test pada bez zmiany i przechodzi z nią. Mutacje: pada 179 z 179 przed scaleniem main i 19 z 19 dopisanych po nim, w tym wszystkie 32 z pierwszej niezależnej kontroli i cztery, które znalazła druga (lampa na piętrach, pula lampy i światło witryn w shaderze, mgła dnia po wejściu pod dach). Równoważnych nie ma.
- Druga niezależna kontrola obejrzała kadry i przyjęła obraz; po niej doszły tylko testy, kod wyglądu jest ten sam.
- `pnpm gates`: wszystkie lokalne bramki zielone, złoty hash bez zmian. Pełne testy pakietów robi CI.
- `e2e/npr-perf.spec.ts`: 17 z 17 za pierwszym razem (load 3,9 → 5,7). Migawki NPR bez parametru bez zmian, budżety scen w limicie.

- Po drugiej kontroli doszły tylko testy (kod wyglądu bez zmian): obrzeże ścian i awaryjne lampy z daleka, a z własnego przeglądu 21 podpięć w shaderze dziewięć dalszych. Każda z tych mutacji pada, lista w `docs/mutacje/adr0143-p1b-podpiecie.json`. Trzecia, krótka kontrola przyjęła te testy (własne mutacje i sonda na innych ziarnach).

## Nie sprawdzone
- Prawdziwy telefon i niska jakość na urządzeniu. Czas klatki po poprawce kreski (do ośmiu próbek tekstury więcej na piksel postaci, drzwi i dalekich zabytków).
- Migotanie jasnego obrysu w ruchu.
- Kadry razem z `?look=elewacje` (nadbudowy z P3b).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
