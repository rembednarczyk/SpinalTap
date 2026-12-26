Nad deptakiem przy klinice wiszą gęste kable z lampionami, tak jak na wizji. Całość jest za `?look=elewacje` (i w `?look=full,elewacje`). Bez parametru gra się nie zmienia.

## Co widać
- **Wachlarze kabli:** 48 kabli i 640 lampionów w 15 miejscach między x 246 a 404. Z jednego miejsca na ścianie wychodzą zwykle trzy kable do trzech miejsc naprzeciw, przy klinice cztery, a czwarty jest bez lampionów. Dotychczasowe losowe kable z tego odcinka znikają.
- **Haki i maszt:** każdy kabel trzyma hak z płytką na tynku, co najmniej 30 cm od okna. Na kościele Świętego Ducha nic nie wisi: ostatni wachlarz jest przywiązany do masztu z 2077 roku, który stoi przed murem.
- **Lampion:** papierowe pudełko 23 na 31 cm z ciemną ramką, czapką i krótką zawieszką, w środku jaśniejsze i cieplejsze. Wiszą co 1,55 m, każdy obrócony trochę inaczej. Kabel ma jeden kolor: bursztyn, turkus, czerwień, róż albo fiolet.
- **Dzień:** lampiony są zgaszone, widać samo kolorowe szkło.
- **Telefon:** te same kable, a lampion to jeden świecący kwadrat zwrócony do patrzącego.
- **Reszta miasta z parametrem:** kable wiszą tam, gdzie wisiały, zmienia się tylko wygląd lampionu.

## Jak to działa
- `mapcity/lantern-lines.ts`: stała tabela kabli. `streetLanterns()` podaje położenie i kolor każdego lampionu dla następnego etapu (światło neonów, P1d-2).
- `mapcity/lantern.ts`, `lantern-shader.ts`, `street-lanterns.ts`: bryła, hak i maszt w siatce ścian, szkło w siatce szyldów. Nie ma nowej siatki ani nowego wywołania rysowania.
- `drones/patrol-world.ts`: niskie patrole przelatują nad kablami, tak jak nad rzędami kurtyn.
- `mapcity/sign-lettering.ts`: przeniesione bez zmian z `map-signs.ts`, żeby plik zmieścił się w limicie 500 linii.

## Pomiary (z parametrem)
| | main | po |
|---|---|---|
| kable i lampiony na tym odcinku | losowe | 48 i 640 |
| wierzchołki nadbudów zasłonięte kablami, średnio z 9 domów | 4,0% | 3,7% |
| najgorszy dom (r1156579) | 1,0% | 2,3% |
| mrugające piksele przy ruchu oka co 3 cm, kadr z 50 m (granica 0,40%) | 0,33% | 0,38% |
| to samo, kadr `mega` | 0,36% | 0,40% |
| trójkąty na telefonie, komórka kliniki (bliska siatka i szyldy) | 18,2 tys. | 20,3 tys. |
| wierzchołki bliskiej siatki na komputerze, komórka kliniki | 110,6 tys. | 148,7 tys. (+38,1 tys., z tego kable i lampiony 36,6 tys.) |
| to samo, komórki sąsiednie 1:-1 i 3:-1 | 61,1 i 45,6 tys. | 76,6 i 51,2 tys. |
| wierzchołki siatki szyldów na komputerze, komórki 2:-1 (klinika), 1:-1 i 3:-1 | 5,5, 11,8 i 2,9 tys. | 21,2, 21,9 i 5,5 tys. |

## Sprawdzone
- **Bez parametru, obraz:** dwa kadry (`mega` i `prog`, 22:00) porównane z main. Różnią się tylko obłoki pary przy ulicy (w `mega` 386 pikseli o najwyżej 3 stopnie z 255). Te same miejsca różnią się między dwoma zdjęciami tej samej wersji. Poza parą: 0 innych pikseli.
- **Bez parametru, patrole:** te same pasy co na main, punkt w punkt (13 w całym mieście), i te same bryły w powietrzu.
- **Z parametrem, patrole:** te same miejsca, a pas z x 435 leci do x 360 zamiast 371, bo nie ucinają go już losowe kable.
- **Prześwit i kolizje:** test sprawdza każdy kabel i lampion na narysowanym mieście. Nic nie przecina szyldów, prętów kurtyn, wykuszy, balkonów, nadbudów, koron drzew ani telebimów, a wszystko wisi co najmniej 3,5 m nad brukiem.
- **Mutacje:** `docs/mutacje/adr0143-p3b3.json`, 195 z 195 zgodnych: 193 padają, a dwie (gęstość miary kabla) z założenia nic nie zmieniają. Liczby lampionu są przesunięte w obie strony. Kolor, obrót, zawieszka i kwadrat na telefonie mają test tam, gdzie są rysowane (`lantern-wiring.test.ts` porównuje gotową komórkę z tabelą kabli); czego testy nie pilnują, jest w „Znanych brakach”.
- **Migawka `nadbudowy-2077`** jest nowa, bo lampiony wchodzą w jej kadr (różnica 6% pikseli). Obejrzana: wiszą nowe wachlarze, a na fasadzie Neon Koi wrócił balkon, który wcześniej ustępował losowym kablom.

## Czego jest mniej niż na wizji
Przy x 286 wiszą dwa kable zamiast trzech: trzeci przechodziłby przez koronę drzewa.

## Znane braki
- Maszt przy kościele (x 394,8; z -89,9) nie ma kolizji: stoi 0,66 m od muru, a gracz i przechodnie mogą przez niego przejść. Zmiana nie rusza symulacji.
- Migotanie w kadrze `mega` (0,397%) jest tuż pod granicą 0,40%, bez zapasu.
- Bez własnego testu zostają trzy drobne rzeczy: bruk podawany lampionom losowych kabli przy budowie komórki (dotyczy 2 ze 125 kabli w okolicy), wybór skrzynek patroli przy samej krawędzi zasięgu i wysokość pojedynczego haka zmieniona w granicach dozwolonego zakresu.

## Czego nie sprawdzono
- Prawdziwego telefonu i karty graficznej: kadry są z przeglądarki bez GPU, a czas budowy komórki kliniki zmierzono tylko wskazówkowo, w teście na obciążonej maszynie: najkrócej 126 ms wobec 88 ms na main.
- Odbić lampionów na mokrym bruku nie ma, należą do P1c. Światła lampionów na ścianach też nie ma, należy do P1d-2.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
