Etap 2 i kadry 0c planu `docs/plany/odchudzanie-miasta.md` (ADR-0079 E3b).

## Co robi
- Obie mapy cienia rysują tylko postacie stojące w kwadracie, który pokrywają: 6 do 28 m od środka w osiach światła i 3 m zapasu. Miasto, wagon metra, broń na ziemi i ciało na ragdollu są rysowane zawsze.
- Do kogo należy siatka, mówią jej rodzice (`npr/shadow-square.ts`). Model z puli i broń, która wypadła z ręki, zmieniają właściciela same.
- Usta, brwi, rzęsy i oczy modeli nie rzucają cienia. Skóra twarzy, włosy i ubrania rzucają jak dotąd.
- Skóra twarzy w cieniu bierze kości swojej postaci. Dotąd brała je od pierwszej na liście (ta sama przyczyna co G-974), a po filtrze lista zmienia się w marszu.

## Liczby
Nowa scena `rynek-modele` w `e2e/models.spec.ts`: Rynek, 20:00, deszcz, 11 osób w modelach, 806x271.

| Wywołania na klatkę | Przed | Po |
|---|---|---|
| Razem | 449 | 366 |
| Cień | 129 | 46 |
| Bufor geometrii | 125 | 125 |

Limit w `perf-budgets.json`: 378 wywołań, 181 siatek (zmierzone 175). Pozostałe limity bez zmian.

## Obraz
Trzy kadry: twarz z bliska, ktoś tuż poza kwadratem cienia, marsz. W wycinku z postacią nie ma ani jednego piksela ponad próg 0,2, zarówno między dwoma przebiegami bez zmiany, jak i przed i po zmianie. Warunku „0 różnych pikseli” między dwoma przebiegami bez zmiany nie udało się spełnić dosłownie: na całym kadrze różni się słabo 299 do 1067 pikseli (smugi deszczu), w wycinku 15 do 170. Po zmianie jest podobnie: 335 do 653 na kadrze, 21 do 86 w wycinku. Migawki mają ostrzejszy próg 0,1, bo przy 0,2 brak nocnego cienia na bruku prawie by nie wyszedł.

**Po scaleniu #2069 (buty) i #2061:** ta sama scena ze zmianą i bez niej na jednym main: 363 zamiast 445 wywołań (cień 46 zamiast 128), najwyżej 19 pikseli kadru ponad 25/255, wszystkie w smugach deszczu. Migawkę `rynek-twarz` odświeżono, bo Seki stoi po #2069 o ułamek piksela inaczej.

## Sprawdzone
- `pnpm dowod`: testy padają bez zmiany i przechodzą z nią. Mutacje: 21 z 21 pada (`docs/mutacje/adr0079-cien.json`), w tym zapas 3 m w dół i w górę.
- Zapas 3 m: najdalszy zmierzony wierzchołek postaci stojącej, padającej, leżącej, obalonej i niesionej na barku jest 2,24 m od jej korzenia; przy wsiadaniu do auta 2,81 m (pomiar kontroli).
- Reguła twarzy: wszystkie siedem plików obsady.
- `pnpm gates`: wszystkie siedem zielonych. Pierwszy bieg padł na `hats-in-view.test.ts` i znalazł błąd tej zmiany: usta i oczy modelu nie bledły z postacią przy bliskiej kamerze. Naprawione, dowód, mutacje, e2e i bramki puszczone ponownie.
- E2e nowej sceny zielone po ostatniej zmianie kodu, na zapisanych migawkach.

## Do wiadomości
- Niezależna kontrola: mapa cienia z filtrem i bez niego nie różni się ani jednym tekselem w marszu, przy krawędzi kwadratu, na barku i w jeździe.
- Pomiar odniesienia z telefonu sprzed zmiany: 24.12, 29,5 ms, cień 3,18 ms (ADR-0079). Po zmianie jeszcze nie mierzono. Plan zakładał spadek cienia z ok. 3,5 do 2,4 ms.
- Starszy test tego pliku („placeholder VRoid cast”) na maszynie agentów (3 biegi) nie zdąża wczytać ekranu tytułowego w 60 s, także bez tej zmiany. Rozstrzyga CI.
- Nowa scena trwa lokalnie od 1,9 do 2,3 min przy limicie testu 5 min.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
