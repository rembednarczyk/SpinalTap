Nad deptakiem przy klinice wiszą gęste kable z lampionami, tak jak na wizji. Całość jest za `?look=elewacje` (i w `?look=full,elewacje`). Bez parametru gra się nie zmienia.

## Co widać
- **Wachlarze kabli:** 47 kabli i 605 lampionów w 15 miejscach między x 246 a 404. Z jednego miejsca na ścianie wychodzą zwykle trzy kable do trzech miejsc naprzeciw, przy klinice cztery, a czwarty jest bez lampionów. Dotychczasowe losowe kable z tego odcinka znikają.
- **Lampion:** papierowe pudełko 23 na 31 cm z ciemną ramką, czapką i krótką zawieszką, w środku jaśniejsze i cieplejsze. Wiszą co 1,55 m, każdy obrócony trochę inaczej. Kabel ma jeden kolor: bursztyn, turkus, czerwień, róż albo fiolet. Co dwunasty lampion lekko drga.
- **Dzień:** lampiony są zgaszone i prawie ich nie widać.
- **Telefon:** te same kable, a lampion to jeden świecący kwadrat zwrócony do patrzącego.
- **Reszta miasta:** kable wiszą tam, gdzie wisiały, zmienia się tylko wygląd lampionu.

## Jak to działa
- `mapcity/lantern-lines.ts`: stała tabela kabli. `streetLanterns()` podaje położenie i kolor każdego lampionu dla następnego etapu (światło neonów, P1d-2).
- `mapcity/lantern.ts`, `lantern-shader.ts`, `street-lanterns.ts`: bryła w siatce ścian, szkło w siatce szyldów. Nie ma nowej siatki ani nowego wywołania rysowania.
- `drones/patrol-world.ts`: niskie patrole przelatują nad kablami, tak jak nad rzędami kurtyn.
- `mapcity/sign-lettering.ts`: przeniesione bez zmian z `map-signs.ts`, żeby plik zmieścił się w limicie 500 linii.

## Pomiary
| | main | po |
|---|---|---|
| kable i lampiony na tym odcinku | losowe | 47 i 605 |
| wierzchołki nadbudów zasłonięte kablami, średnio | 4,5% | 2,7% |
| najgorszy dom (r1156579) | 1,3% | 1,7% |
@@MIG@@
| trójkąty na telefonie, komórka kliniki | | +2,9 tys. |
| wierzchołki bliskiej siatki, komórka kliniki | | do +30 tys. |

@@ZERO@@
- **Prześwit i kolizje:** test sprawdza każdy kabel i lampion na narysowanym mieście. Nic nie przecina szyldów, prętów kurtyn, wykuszy, balkonów, nadbudów, koron drzew ani telebimów, a najniższy lampion wisi co najmniej 3,5 m nad brukiem. Żaden kabel nie jest zaczepiony o zabytek.
- **Patrole:** bez parametru te same pasy. Z parametrem te same miejsca, a pas z x 435 kończy się na x 336 zamiast 371, bo nie ucinają go już losowe kable.

## Czego jest mniej niż na wizji
Przy x 286 wisi jeden kabel zamiast trzech: dwa pozostałe przechodziłyby przez koronę drzewa.

## Czego nie sprawdzono
- Prawdziwego telefonu i karty graficznej: kadry są z przeglądarki bez GPU, a czasu budowy komórki nie zmierzono.
- Odbić lampionów na mokrym bruku nie ma, należą do P1c. Światła lampionów na ścianach też nie ma, należy do P1d-2.
