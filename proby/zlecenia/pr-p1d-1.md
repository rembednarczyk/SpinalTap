Farba i kolor z wizji „Pełna moc”: miasto wygląda jak malowane, a kreska, napisy i postacie zostają ostre. Całość jest za `?look=farba` i w `?look=full`. Bez parametru gra się nie zmienia.

## Co widać
- **Farba:** bruk, kałuże, cienie i przejścia światła na ścianach zlewają się w plamy pędzla. Krawędź zostaje krawędzią.
- **Kolor:** tony są pełniejsze, cienie schodzą w śliwkę, brzegi kadru są przygaszone. Jasność ulicy ustala nadal mrok z P1b.
- **Czyste zostają:** postacie, broń, kontury, szyldy, neony i kable. Szyby z pokojami i dalekie wieże biorą ćwierć farby. Skaner zdejmuje farbę.

## Jak to działa
- `npr/paint-look.ts` (filtr Kuwahary) i `npr/film-curve.ts` (krzywa koloru): liczby z `docs/plany/karta-wizji.md` i `post.js` próby.
- `npr/paint-pass.ts`: jeden przebieg całego ekranu, pierwszy w łańcuchu, przed cieniem styku i kreską. `npr/scene-passes.ts` trzyma kolejność; odbicia mokrej ulicy (P1c) wchodzą przed farbę.
- Materiały zapisują w alfie sceny, co farba omija. To ten sam kanał, z którego czyta kreska z P1.

## Odstępstwa od karty wizji
| Liczba | Dlaczego inaczej |
| --- | --- |
| krzywa i odcień nie zmieniają jasności cieni, bez ekspozycji 1,16 | jasność cieni ustala mrok P1b |
| winieta 50% gasi tylko światło | na cieniu mroku dokładała w kadrze `mega` 2,9 pkt ciemnych pikseli |
| jasne światła trzymają barwę dzielnicy | pomarańczowe okno robiło się żółte |
| próg krawędzi pędzla 660 zamiast 1800 | gra trzyma w scenie wartości ekranu i jest 2,4 razy ciemniejsza od kadrów wizji |
| `low`: 2 próbki na wycinek | telefon; wizja ma 6 i 4 |

## Pomiary (przed = P1b, noc w deszczu)
| Miara | Przed → po |
| --- | --- |
| cień poniżej 0,12, 7 kadrów | zmiana od −3,0 do +0,4 pkt; Rynek 60,7 → 57,6%, Kowalska 63,8 → 62,5%, Cyrulicza 59,5 → 58,6% |
| nasycenie tonów średnich, 4 kadry wizji | 0,32–0,37 → 0,41–0,48 (wizja 0,39–0,46) |
| nasycenie cieni, 4 kadry wizji | 0,31–0,39 → 0,42–0,49 (wizja 0,28–0,43) |
| kontrast sylwetek z 5 i 15 m, bez cienia rzucanego | −0,2 do −0,9% |
| kontrast sylwetek z 5, 15 i 30 m, z cieniem rzucanym | od +1 do −6% |
| drzwi z 5, 15 i 30 m, rama wobec ściany | 0 do −1,5% |
| piksele postaci przed korekcją obrazu, 3 kadry | 0 różnych z 6989 |
| marsz, piksele zmienione o ponad 12 | deptak 7,4 → 7,0%, Grodzka 9,8 → 9,1% |
| marsz, migające piksele | deptak 0,045 → 0,050%, Grodzka 0,122 → 0,135% |
| obrót, migające piksele | deptak 2,20 → 2,16%, Grodzka 0,77 → 0,75% |

Koszt:
| | `high` | `medium` | `low` |
| --- | --- | --- | --- |
| próbki obrazu na piksel | 49 | 33 | 17 |
| przebiegi | +1 | +1 | bez zmian (farba zastępuje pusty przebieg) |
| pamięć przy 1280 × 720 (z rozmiaru tekstury) | +3,5 MB | +3,5 MB | bez zmian |
| sam przebieg, 960 × 540, bez karty graficznej | ok. 370–380 ms | 290–350 ms | 95–150 ms |

- Cała klatka `high` bez karty graficznej: deptak 2250 → 2417 ms, druga ulica 1853 → 2035 ms. Czas procesora bez wzrostu. To stosunki na zajętej maszynie, nie czasy na telefonie.
- Gdy telefon nie wyrobi, najpierw odpada pędzel, a kolor zostaje: sam kolor kosztuje ok. 35 ms w tej samej skali.

## Czego nie spełnia
- **Kontrast sylwetek i drzwi „nie niższy niż po P1b”:** jest minimalnie niższy. Większość straty to cień postaci na ziemi, który pędzel rozjaśnia i rozmywa (jego kontrast spada o 6–22%).
- **8/10 w cesze farby nie jest ocenione** i raczej nie wyjdzie samą farbą: ściany gry są gładkie, więc pędzel nie ma czego scalić. Faktura tynku z wizji to P3a-3.
- Fugi drobnego bruku na Rynku i cienkie linie płyt zlewają się z odległością.

## Sprawdzone
- Test pada bez zmiany i przechodzi z nią (`pnpm dowod`). Mutacje: pada 131 z 131, każdy próg w obie strony (`docs/mutacje/adr0143-p1d-farba.json`). Trzy przechodziły w pierwszym biegu: dwie dostały test, trzecia była równoważna i sięga teraz dalej.
- Programy shaderów bez parametru: 0 różnych z 4124 układów.
- `pnpm gates`: wszystkie lokalne bramki zielone, złoty hash bez zmian. `hashes:check` przeszedł dopiero w powtórce, wcześniej jeden test samochodów przekraczał limit 20 s na przeciążonej maszynie.
- `e2e/npr-perf.spec.ts`: 17 z 17 testów przeszło, ale w trzech biegach. W dwóch pierwszych część padła na limicie czasu, żaden na różnicy obrazu ani budżecie. Rozstrzyga CI.

## Nie sprawdzone
- Prawdziwy telefon i karta graficzna.
- Niezależna ocena obrazu obok wizji.
- Kadry razem z `?look=elewacje` (nadbudowy z P3b).
- Biały panel w garażu P-1 szarzeje pod krzywą wizji; wnętrza są czytelne, ale tę zmianę warto obejrzeć.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
