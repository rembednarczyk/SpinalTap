# ADR-0145: Pełny ruch kości z klipów Mixamo

- Status: przyjęty (29.12); u Seki włączony na stałe (#2211), reszta obsady w budowie, zob. „Etapy”
- Data: 29.12
- Decyzje użytkownika: `docs/decyzje.md`, „Pełny ruch kości z animacji” i „Pełny ruch i lżejsza kreska” (29.12)
- Glitche: G-2252; zasięg ciosu zostaje w G-2116

## Kontekst
Klip (`body-clips.generated.ts`, ADR-0090) trzyma kierunki kończyn, a rig składa z nich najkrótszy obrót. Ginął więc obrót dłoni i przedramienia wokół własnej osi, a obojczyki, trzy kręgi, szyja, stopy i palce stóp nie brały z klipu nic. Wstający opierał się na czubkach prostych palców.

## Decyzja
Wzorzec: retargeting obrotów względem pozy wyjściowej i dosunięcie dłoni i stóp po nim, jak w Unity Humanoid (muscle space i IK Goals) i w UE IK Retargeter (FK chains, potem IK goals).

1. **Zapis.** `full-clips.generated.ts`: dla siedmiu grup ruchów (chód i bieg, dwa ciosy, przewrót, dwa wstawania) obroty 22 kości na klatkę, 4 bajty na obrót, do tego wysokość najniższego punktu stóp i udział ciężaru na dłoniach. Robi go import (`tools/animations/src/full.ts`) z plików FBX, których nie ma w repozytorium.
2. **Odtworzenie.** Kości, których rig nie ma, trzyma `clips/full-pose.ts`, a na model kładzie je `full-bones.ts`. Postać bez `CharacterRig.full` idzie tą samą drogą co dotąd, bit w bit.
3. **Dosunięcie** (`plantFull`, po wszystkich pozach klatki): stopy na wysokość z klipu, wyjście z przewrotu po ziemi, dłoń niosąca ciężar płasko, a ciało schodzi do niej tyle, ile trzeba. Oparta samotnie dłoń schodzi na palce i puszcza razem z ciężarem z klipu.
4. **Bieg.** Miednica idzie w górę i w dół jak w klipie, a różnicę długości nóg biorą kolana; same stopy dokładały jedno skinienie głowy na krok.
5. **Kto.** Seki na stałe. `?ruch=dawny` pokazuje stary ruch do porównań i znika z porcją obsady.

## Czego pilnują testy
| Test | Co |
|---|---|
| `tools/animations/test/wiernosc.test.ts` | kąt każdej kości do klipu, próg na ruch i kość najwyżej 2 stopnie nad zmierzonym |
| `tools/animations/test/wysokosci.test.ts` | głowa, miednica i stopy obok oryginału; dłoń do 15 stopni od gruntu i do 1,5 cm w ziemi |
| `tools/animations/test/ustawienie.test.ts` | stawy we wszystkich ruchach i przejściach, do 3 mm od obejrzanych |
| `packages/engine/test/full-motion.test.ts` | reszta ruchów Seki bit w bit; u reszty obsady pełny ruch się nie włącza (ten warunek wygasa z etapem 2) |
| `packages/engine/test/motion-others.test.ts` | Kaito i Mei w chodzie, biegu, ciosie i powaleniu do 2 mm od stanu sprzed zmiany (wygasa z etapem 2, test do przepisania) |
| `packages/engine/test/full-motion-edges.test.ts` | wejście i zejście pełnego ruchu: chód, powalenie, auto, obrót między klatkami klipu |

## Etapy
| Etap | Zakres jednego PR-a | Zależy od |
|---|---|---|
| 1 (zrobione 30.12, #2211) | Seki | nic |
| 2 | reszta obsady, film dla użytkownika przed scaleniem (decyzja 29.12); znika `?ruch=dawny`, testy `full-motion` i `motion-others` przepisane | 1 |
| 3 | sprawdzenie, czy reguła dłoni nad ziemią (#2190, #2196) jest jeszcze potrzebna (decyzja 29.12), i zdjęcie pięciu wyjątków dłoni Moriego (G-2254); jeśli przyczyna zostanie, prosty łokieć w pliku generatora | 2 |
| 4 | powrót do poprawek pojedynczych ruchów, które czekały na wynik: G-2054, G-2055, G-2174, G-2179 | 2 |

ADR-0075 etap 3 (krótsze zabicie w chwycie) rusza te same dłonie, więc idzie po etapie 2.

## Konsekwencje
- Nowy klip z pełnym ruchem: import, tabela wierności i film trzech kolumn (`tools/animations/src/porownaj/film/film.ts`), obejrzany klatka po klatce.
- Zmiana stałej w `clips/full-*.ts` zmienia `ustawienie.json`: `USTAWIENIE=1` zapisuje go od nowa po obejrzeniu filmu.
- W pełni utykająca, broń w ręku, osłona, auto i czynności zostają przy starym ruchu; lekko ranna ma mieszankę obu, tak jak miesza się jej utykanie.
