Poprawki po weryfikacji #1339 (ADR-0114 E1c, część 1).

## Zmiany
- **Niezmiennik „zaparkowane auta nie nachodzą na siebie”** (`parked-overlap.test.ts`). Nowa funkcja `overlappingPairs` w `parked-clash.ts` sprawdza pary niezależnie od `ParkedClash`. `parkedStages` w `parked-cars.ts` daje auta każdego sposobu układania przed ostatnim przejściem; kolejność i wynik bez zmian.
  - żadna para z `PARKED_CARS` (298 aut) nie nachodzi na siebie;
  - w krawężnikach (18) i zatokach (34) brak par w obrębie sposobu;
  - alejki zostawiają nakładanie ostatniemu przejściu (62 pary), więc test ich nie obejmuje.
- **Rodzaj skanu `parked-car-on-car`**: dziś 0 miejsc, bez pliku bazy.
- **Wspólne obrysy mebli** w indeksie mapy i indeksie ciał: te same obiekty prizmatów zamiast kopii. Heap obu indeksów po GC: 16,2 MB → 8,8 MB (−7,4 MB; na cały Lublin ok. 1,1 GB mniej).

## Dowód
| Mutacja | Test | Skan |
|---|---|---|
| bez `laid.add(spot)` w `stripCars` | czerwony | zielony (ostatnie przejście usuwa auta na sobie, w grze ich nie ma) |
| bez `laid.add(c)` w `parkedCars` | czerwony (62 pary) | czerwony |

Test `furniture-index` pada na pliku sprzed zmiany (`Object.is`), przechodzi z nią.

## Sprawdzone
typecheck, lint, depcheck, build; sim, engine, glitch-scan, code-health (5641 testów), app (700). 12 skrótów struktur miasta i `SHAPED_TERRAIN` równe co do bitu. Złoty hash bez zmian. e2e nie puszczane lokalnie (brak zmiany wyglądu).

Wzorzec: Flyweight (GoF) dla wspólnych obrysów; niezmiennik jako test własności (property check) niezależny od implementacji.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
