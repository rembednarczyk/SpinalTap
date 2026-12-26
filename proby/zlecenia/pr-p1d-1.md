Farba i kolor z wizji „Pełna moc”: miasto wygląda jak malowane, a kreska, napisy, broń i postacie zostają ostre. Całość jest za `?look=farba` i w `?look=full`. Bez parametru gra się nie zmienia.

## Co widać
- **Ściany:** kolor kamienicy w plamach, fioletowe zacieki i poszarpany brzeg światła, jak w wizji. Wzory są związane ze światem, więc nie pływają po ekranie.
- **Kolor:** cienie schodzą w śliwkę światła dzielnicy, najgłębsza czerń ma dno. Jasność ulicy ustala nadal mrok z P1b.
- **Na farbie, nie pod nią:** kreska, fugi płyt i bruku, bonie, gzymsy, szprosy.
- **Czyste zostają:** postacie, ludzie siedzący na ławkach i przy stolikach, broń, szyldy, neony i kable. Para przed postacią już tego nie zmienia. Skaner zdejmuje farbę.

## Jak to działa
- `npr/paint-look.ts` (filtr Kuwahary) i `npr/film-curve.ts` (kolor): liczby z `docs/plany/karta-wizji.md` i `post.js` próby.
- `npr/wall-paint.ts`: trzy wzory ściany z karty, jedna tekstura 256² liczona przy starcie.
- `npr/paint-pass.ts`: jeden przebieg całego ekranu, pierwszy w łańcuchu, przed cieniem styku i kreską. Odbicia mokrej ulicy (P1c) wchodzą przed farbę.
- Materiały zapisują w alfie sceny, co farba omija. `keepMarks` pilnuje, żeby rzeczy przezroczyste tego nie nadpisywały.

## Odstępstwa od karty wizji
| Liczba | Dlaczego inaczej |
| --- | --- |
| krzywa i odcień nie zmieniają jasności cieni, bez ekspozycji 1,16 | jasność cieni ustala mrok P1b |
| odcień cienia ze światła otoczenia dzielnicy, zamiast stałego granatu | stały granat dawał zimną czerń (R/B 0,60 na Krakowskim) |
| dno czerni 0,028, nie 0,03–0,04 | wyższe obniżało kontrast ciemnej sylwetki na ciemnym tle |
| wzory ściany i próg pędzla (660 zamiast 1800) przeliczone | wizja liczy w świetle liniowym, gra trzyma wartości ekranu |
| malunek ściany razy 1,09, wzory o 1,5 mipmapy grubsze | oddaje jasność zabraną przez zacieki; drobniejsze migały |
| w dzień słońce bez przesunięcia progu | równo oświetlona ściana robiła się w łaty |
| jasne światła trzymają barwę dzielnicy, winieta gasi tylko światło | pomarańczowe okno robiło się żółte |

Winiety i kontrastu z `Grading` nie wyłączałem, bo nie działają na shadery miasta (tylko na zwykłe materiały Babylona). To samo dotyczy krzywych dzielnic. Ziarno ma z farbą połowę siły.

## Pomiary (przed = P1b, noc w deszczu)
| Miara | Przed → po |
| --- | --- |
| cień poniżej 0,12 | klinika 53,1 → 53,6%, Neon Koi 66,4 → 66,3%, deptak 76,4 → 76,3%, dachy 82,8 → 82,8%, Rynek 46,1 → 45,9% |
| R/B cienia (jasność 0,06–0,12) | klinika 0,77 → 0,88 (wizja 0,88), Neon Koi 0,81 → 0,91 (1,08), deptak 0,77 → 0,87 (0,86), dachy 0,71 → 0,84 (0,78), Rynek 0,61 → 0,64 |
| prawie czarne (poniżej 0,04) | klinika 17,5 → 15,8%, Neon Koi 36,9 → 30,7%, deptak 34,9 → 28,4%, dachy 31,9 → 25,0% |
| zmienność jasności gładkiej ściany kliniki | 0,051 → 0,170 (ocena obrazu podała dla wizji 0,157 i 0,204) |
| kontrast ośmiu sylwetek (ta sama poza na obu tłach) | siedem bez zmian albo w górę (Seki 0,161 → 0,165), najgorsza 0,424 → 0,420 |
| rama drzwi wobec ściany | Ramen 0,46 → 0,53 i 0,40 → 0,53, Rynek 0,780 → 0,778 |
| piksele postaci, broni i napisów zmienione przez farbę | 0 w 12 kadrach |
| migające piksele | marsz 1,12 → 1,05%, obrót 1,50 → 1,76% |
| reszta po dopasowaniu ruchu (pływanie) | marsz 0,95 → 1,13, obrót 0,90 → 0,96 poziomu z 255 |

Koszt, 1280 × 720, bez karty graficznej, zajęta maszyna, po jednym pomiarze (wersja przed pogrubieniem wzorów ściany, które nie dodaje pracy):
| | `high` | `medium` | `low` |
| --- | --- | --- | --- |
| cała klatka | 2800 → 2992 ms | 2539 → 2538 ms | 662 → 953 ms |
| sam przebieg farby | 221–278 ms | 137–238 ms | 124–129 ms |
| przebiegi | +1 | +1 | bez zmian |
| wywołania rysowania | 439 → 440 | 426 → 427 | bez zmian |

Pamięć: tekstura wzorów 0,35 MB i jeden bufor ekranu na `high` i `medium`. Gdy telefon nie wyrobi, najpierw odpada pędzel, a kolor zostaje.

## Sprawdzone
- Dowód: testy padają na plikach sprzed zmiany i przechodzą z nią. Mutacje: 238, każdy próg w obie strony, wszystkie wykryte. `--auto-progi`: 8 z 10, a dwie pozostałe zmieniają numer trybu rysowania broni (`SOLID_MODE`), który jest nazwą, nie progiem. Test pilnuje, że nie jest to tryb Babylona.
- Bez parametru: klatka odniesienia (`?reference`) ma 0 różnych pikseli wobec `main`. Trzy shadery mają inny tekst, wynik jest ten sam.
- Ogranicznik błysków przepuścił 3 z 8 i odmówił kolejnym; opcja mniejszych efektów zdejmuje i przywraca cień styku i poświatę.
- `pnpm gates`: zielone. Złoty hash bez zmian. `e2e/npr-perf.spec.ts`: 17 z 17, migawki bez zmian (load 8). Skan glitchy na świeżo: 359 z 359. Pełne e2e puszcza CI.

## Czego nie ma
- Czasu na prawdziwym telefonie: do sprawdzenia przed P2.
- Światła i mgły (P1d-2), mokrej ulicy (P1c), tynku z ubytkami i cegłą (P3a-3). Dlatego Neon Koi, deptak i dachy są nadal dużo ciemniejsze niż w wizji.
- Odcień kabla łapie też inne rzeczy w tym samym kolorze: zostają bez farby.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
