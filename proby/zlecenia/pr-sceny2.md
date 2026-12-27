Naprawia: G-2144, G-2145, G-2146

Postać spotkania na ulicy nie stawała ponownie, gdy Seki odeszła daleko i wróciła, a scena ruszała bez niej i przepadała. Zabita przed sceną wracała żywa po wczytaniu albo jej scena grała się bez nikogo. Wspomnienie mogło otworzyć się w aucie albo w locie.

## Zmiana
- **G-2144.** `street2.npcs` trzyma id postaci, która odeszła ze świata razem z kawałkiem mapy. Gra szuka teraz samej postaci w świecie, nie jej id: gdy jej nie ma, stawia nową. Scena, która ma postać, nie rusza bez niej. Sceny bez postaci (automat, kontener) bez zmian.
- **G-2145.** Postać sceny nie ma klucza, więc jej śmierć nie zostawiała flagi, po której gra pamięta śmierć innych postaci. Teraz zostawia `dead:<npcKey sceny>`. Zabita nie staje, jej scena się nie gra, nie liczy się jako obejrzana i nic nie wypłaca. Flagi są w zapisie, więc schemat bez zmian.
- **G-2146.** Wspomnienie, otwarcia aktów II i III oraz epilog idą jedną drogą i pytają teraz też o `freeHands`, tak jak sceny uliczne. Ruszają zaraz po wyjściu z auta albo lądowaniu.

## Pomiar
- Powrót z 120, 250 i 500 m: przed zmianą nikogo na miejscu, po zmianie jedna postać i scena z nią. Z 40 m ta sama postać co wcześniej.
- Dojście do każdej z 15 scen z dwóch stron (30 przejść, sonda z ustawianą pozycją, 5 m/s): krok startu, id i miejsce postaci te same co na 96e00a01b.

## Zachowanie, które warto znać
- Z ciałem na ramieniu, na drabinie i w fotelu kina wspomnienie też czeka, bo tak działa `freeHands`.
- Wspomnienie wywołane w metrze gra się po wyjściu na peron, tak jak dotąd, także po wczytaniu w wagonie.
- Ciało postaci sceny nadal znika z kawałkiem mapy i nie wraca po wczytaniu (ADR-0119 E5); trwała jest tylko śmierć.
- Ekran końcowy pyta nadal tylko o spokój po strzale. Bez zmian.

## Testy
`street-scene-start` i `recall-partner`: `pnpm dowod` pada bez zmiany i przechodzi z nią. Mutacje `docs/mutacje/postac-sceny.json` 13 z 13 (11 na CI, dwie dopisane po kontroli lokalnie), `sceny-uliczne.json` (dwa wpisy dopasowane do nowego kodu) 20 z 20. `pnpm gates` zielone. Złote hashe i schemat zapisu bez zmian, bez nowych tekstów w grze.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
