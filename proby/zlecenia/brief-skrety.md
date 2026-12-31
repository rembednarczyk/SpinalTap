# Zlecenie: skręty na końcach pasów (G-2288)

Zasady: `S/brief-rules.md` (S = /tmp/claude-0/s/999399459739/scratchpad). Zacznij DOPIERO po scaleniu graffiti (ADR-0143 P3i); baza: aktualny origin/main.
Zgoda użytkownika z 31.12: „dodaj skręty po graffiti”.

**Glitch:** na 53 końcach pasów w środku mapy auto staje i czeka, dopóki Seki patrzy. Opis i pomiar: `S/dostawy-piesi/g2288-opis.txt`, `r82b.txt`, `g2288.jsonl`.

**Zrób**
1. Test, który pada: trasa 82 (Słowikowskiego f+b, koniec (881,35; 631,87)) ma ciąg dalszy w Szkolną (trasa 74).
2. `ontoLanes` w `traffic-merges.ts`: drugi próg dla skrętu (dziś tylko cos >= 0,7). Łuk o promieniu od 4 m, cały na jezdni, zgodny z kierunkiem ruchu pasa docelowego. Objąć wszystkie 41 końców; pozostałe 12 wypisz z przyczyną.
3. Sprawdź znaki i zakazy skrętu z danych OSM, jeśli są, oraz pierwszeństwo: auto skręcające ustępuje jadącym pasem docelowym.
4. `pnpm map:przelicz --od osm:props` przez seki-heavy, `pnpm -s hashes:check`, złote ślady ruchu i policji: tylko lista wartości, wpisuje orkiestrator.

**Sondy:** kolizje na skręcie z autem na pasie docelowym, z przechodniem i z Seki; radiowóz w pościgu i na objeździe; długie auta; trzy ziarna; liczba aut stojących na oczach Seki przed i po.
**Kolizje:** kafle `packages/app/public/map/*.json`; nie razem z inną zmianą mapy. Przegląd kuratora topografii obowiązkowy.
