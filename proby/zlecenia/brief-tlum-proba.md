# Zlecenie T0: próba wykonalności tłumu z generatora (za parametrem)

Autor: rola Rendering (`packages/engine/src/renderer`), z małą zmianą w `packages/app` (parametr startu). Zasady ogólne: `S/brief-rules.md` (obowiązują w całości). Skróty: `S/` = `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/`, `K/` = `S/gen22/katalog/`, `rnd/` = `packages/engine/src/renderer/`.

## Cel

Odpowiedź liczbami na trzy pytania, zanim ktokolwiek zacznie budować bibliotekę części:
1. Czy telefon użytkownika narysuje 46 i 128 **różnych** osób z kreską i cieniem w 30 klatkach na sekundę.
2. Czy mieszczą się w pamięci.
3. Ile to kosztuje na `low`, gdzie zapas trójkątów jest prawie zerowy.

To próba, nie funkcja gry. Bez parametru gra ma działać i wyglądać co do piksela tak jak dziś.

**Decyzja użytkownika, która obowiązuje:** „Zakładamy, że wszystkie modele mieszkańców nie będą uproszczone, tylko będą wychodziły z tego generatora”. Liczby mieszkańców nie zmniejszasz. Jeśli wynik jest zły, oddajesz liczby i listę cięć, a nie mniejszy tłum.

## Wejścia (tyle wystarczy na start)

- `K/katalog.md`, rozdziały 10.2, 10.6 i 10.7 (progi i rachunek).
- `K/projekt-tlum.md`, rozdziały 4 (droga D), 5 i 9.
- Kod: `rnd/crowd-views.ts` (dzisiejsza jedna siatka, `write`, `rebuild`, `createMesh`), `rnd/crowd-pose.ts`, `rnd/crowd-puppet.ts`, `rnd/crowd-look.ts`, `rnd/babylon-renderer.ts:253` (gdzie powstaje `CrowdViews`), `packages/engine/src/perf/perf-probe.ts:39`, `packages/app/src/boot-params.ts:25-26` i `:69-79`.
- Budżety: `tools/perf-budgets.json`, sceny `phone-low` i `krakowskie-tpp`.
- Babylon 9.32: `Bones/skeleton` (`prepare`, `getTransformMatrices`, `_computeTextureSize`). `Babylon` importuje wyłącznie `packages/engine/src/babylon.ts`.

## Start

`pnpm wt:start proba/tlum-t0` (własny worktree od `origin/main`). Przed pracą sprawdź, czy otwarty PR nie dotyka tych samych plików (`git merge-tree --write-tree origin/main origin/<gałąź>`), i wpisz wynik do raportu. Commit po każdym kroku, **bez pusha**; wypchnięcie i podanie adresu telefonowi robi orkiestrator.

## Co zbudować

Parametr adresu `?tlum=proba`, z dodatkami rozdzielonymi przecinkiem:

| Wartość | Znaczenie |
|---|---|
| `proba` albo `proba,46` | nowy tłum, 46 osób |
| `proba,128` | 128 osób: 8 w L0, 34 w L1, 38 w L2, 48 w L3 (suma maksimów z projektu) |
| `…,bez-cienia`, `…,bez-obrysu` | wyłącza jeden przebieg |
| `…,panel` | napis z pomiarem na ekranie |

Nieznana wartość ma być jak brak parametru, tak jak przy innych w `boot-params.ts`.

1. **Szkielet z jedną tablicą macierzy.** Podklasa `Skeleton` bez obiektu `Bone` na każdą kość: własna `Float32Array`, tekstura kości czytana w shaderze wierzchołków. Numer kości w wierzchołku = numer osoby × 24 + kość. L0 ma osobny szkielet, 8 miejsc po 60 kości. `_computeTextureSize` jest wewnętrzne, więc dodaj mały test, który pada, gdy nowa wersja Babylona go zmieni.
2. **Trzy siatki:** bliska (L0), średnia (L1 i L2), daleka (L3). Jeden materiał tłumu. Obrys i cień jak w tabeli rozdziału 5 projektu tłumu.
3. **Osoby zastępcze.** Z `base-female.vrm` i `ganger.vrm`: siatki zredukowane do ok. 10, 4, 1,2 i 0,4 tys. trójkątów, przypisane do 24 kości. Redukcję robi skrypt poza grą, w worktree próby; wynik to jeden plik binarny wczytywany tylko z parametrem. Każda osoba jest **skopiowana do bufora osobno**, z innym wzrostem i kolorami, bo inaczej koszt byłby zaniżony. Wierzchołek ma 48 B, jak w rachunku.
4. **Ruch:** chód, siedzenie i kulenie z dzisiejszych funkcji `crowd-pose`. Pozy L2 co drugą, L3 co czwartą klatkę dopiero jako osobny pomiar, nie od razu.
5. **Zmiana wersji:** według wysokości osoby w pikselach, z zapasem 15% między progami.
6. **Panel:** mediana i p95 klatki z ostatnich 30 s, najdłuższa klatka, czas procesora tłumu, wywołania i trójkąty tłumu osobno od reszty sceny, liczba osób w każdej wersji, MiB buforów i tekstur tłumu, MiB obsady i limit profilu. Przycisk „kopiuj wynik” daje jeden wiersz tekstu.
7. **Stałe miejsce pomiaru:** Rynek, to samo ziarno, ta sama godzina 20:00 i kamera w każdym wariancie. Osoby wariantu 128 stoją i chodzą po ustalonej liście punktów, więc wynik nie zależy od symulacji.

Zakazane: zmiana symulacji, zapisu, złotego hasha, istniejących migawek i budżetów. Limit: ok. 25 plików i 100 tur.

## Pomiar przed i po

**Przed** (na `origin/main`, zanim zmienisz kod): sceny `phone-low` i `krakowskie-tpp` oraz stałe miejsce na Rynku, dzisiejszy tłum i `?crowd=off`. Zapisz wywołania, siatki, trójkąty wszystkich przebiegów. **Po:** to samo, każdy wariant osobno, w `S/tlum-t0/pomiar.json`.

Na tej maszynie (bez karty graficznej) liczą się tylko wywołania, trójkąty, pamięć i poprawność obrazu. Czas klatki stąd nic nie znaczy i nie wolno go podawać jako wyniku.

Licznik trójkątów sumuje wszystkie przebiegi, także obrys i G-bufor. Porównuj sumy z sumami. Na `phone-low` wolne jest ok. 41 tys. **na wszystkie przebiegi razem**.

**Obraz do obejrzenia przed oddaniem** (`S/tlum-t0/`):
- 46 i 128 osób z tej samej kamery, w dzień i w nocy, obok dzisiejszego tłumu;
- zbliżenie jednej osoby w chodzie: kreska, obrys i cień leżą na tej samej pozie. Kontrola: wersja z celowo zamrożonym G-buforem ma dać widoczny rozjazd;
- ta sama osoba po obu stronach każdego progu wersji.

## Telefon (robi użytkownik, ok. 15 minut)

Przygotuj listę adresów w kolejności, z jednym zdaniem przy każdym. Na każdym 60 s stania w stałym miejscu na Rynku, potem „kopiuj wynik”.

| Nr | Wariant | Po co |
|---|---|---|
| 1 | `quality=high&crowd=off` | punkt odniesienia całej gry |
| 2 | `quality=high`, dzisiejszy tłum | do przyrostu |
| 3 | `quality=high&tlum=proba,46,panel` | wynik główny |
| 4 | `quality=high&tlum=proba,128,panel` | rozstrzyga o figurach i sprzedawcach |
| 5 | jak 3 z `bez-cienia,bez-obrysu` | ile kosztują przebiegi |
| 6 | jak 3 z `models=off` | ile kosztuje obsada, dziś 299 MiB |
| 7 | `quality=low` i `quality=low&tlum=proba,panel` | koszt na słabym profilu |
| 8 | jak 3, 10 minut chodzenia | nagrzewanie |

Panel musi działać także w wariantach 1 i 2 (np. `tlum=panel`), inaczej nie ma z czym porównać.

## Progi

| Miara (telefon, `high`) | Osób | Dobrze | Do poprawy | Źle |
|---|---|---|---|---|
| Klatka, mediana / p95 | 46 i 128 | do 33 / 50 ms | do 40 / 60 ms | więcej |
| Przyrost wobec dzisiejszego tłumu | 46 / 128 | do 3 / 6 ms | do 6 / 10 ms | więcej |
| Procesor na tłum | 46 / 128 | do 3 / 6 ms | do 5 / 9 ms | więcej |
| Najdłuższa klatka przy wejściu kafla | oba | do 50 ms | do 80 ms | więcej |
| Wywołania tłumu | oba | do 10 | 11–16 | więcej |
| Bufory i atlas tłumu | oba | do 40 MiB | do 60 MiB | więcej |
| Obsada i atlas w limicie profilu | – | mieści się | – | nie mieści się |
| `low`: trójkąty tłumu, wszystkie przebiegi | 5 | do 41 tys. | do 80 tys. | więcej |

**Decyzja z góry:** 46 w „dobrze” otwiera T1. 128 w „dobrze” albo „do poprawy” otwiera etap figur i sprzedawców; „źle” oznacza kroki 1–4 z `K/katalog.md` 10.6 przed tym etapem. Jeśli wariant 1 sam przekracza 33 ms, próba nie mówi nic o tłumie i trzeba to napisać wprost.

Wiersz pamięci na dziś wypadnie „nie mieści się”: 299,0 MiB obsady i ok. 8 MiB atlasu przy limicie 300. To spodziewane. Zapisz zmierzone liczby; rozwiązaniem jest komplet 512 px (ADR-0076, etap 5b), osobne zlecenie.

## Przyjęcie

- Bez parametru: migawki i liczby wywołań bez zmian, złoty hash bez zmian. Test na `bootParams`: brak wartości, zła wartość, każda z tabeli.
- Liczba wywołań tłumu taka sama dla 6, 46 i 128 osób; test na silniku bez ekranu.
- Test, że osoba 17 bierze kości 17 × 24…, i że pada przy przesunięciu o jedną osobę.
- `pnpm gates` (GATES_TSC_JOBS=2) raz na końcu, najwyżej jeden spec e2e lokalnie.
- Obrazy obejrzane, a w raporcie napisane, co na nich widać, także co jest złe.

## Raport (do 2500 znaków)

Commity; tabela przed i po z tej maszyny; lista adresów dla telefonu; co wyszło gorzej, niż zakładał projekt; czego nie sprawdzono. Zdanie o czasie klatki tylko z telefonu. Technik nie przypisuj konkretnej grze bez źródła z `K/katalog.md` 10.3.

Uzupełnienie 23.12: rozmiar paczki gry na razie nie jest kryterium (użytkownik). Mierz go i zapisz, ale nie tnij szczegółu z jego powodu. Pamięć: obok T0 idzie próba KTX2 (brief-0076-ktx2.md), więc w tabeli pamięci podaj też wariant z obsadą ok. 75 MiB.
