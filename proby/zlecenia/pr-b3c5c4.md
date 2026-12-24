Etap B3c5c4 skalowania mapy (ADR-0115): domknięcie pierścienia ruchu po krawędziach grafu policji, rewiry i patrol z tabeli tras.

**W3.** Wiersz tabeli tras ma pole `links`: trasy, w które graf policji skręca z węzłów tej trasy. Piecze je `osm:props`, a `bakedDiffers` sprawdza je z grafem gry. `TrafficRing.wanted` dokłada ich kafle dla każdej trasy jezdnej w zasięgu i dla jej łańcucha `then`. Test sprawdza warunek mocniejszy niż w briefie: trasa, na której kończy się krawędź, jest cała jezdna. Na main samo domknięcie zostawiało 409 krawędzi do duchów, z tą zmianą 0.

**W1.** Rewiry biorą dzielnicę i pętlę z tabeli (`TRAFFIC_DISTRICTS`, `TRAFFIC_LOOPS`, nowe pole `loop`). `routeDistrict` i `routeLoops` zostają tylko do pieczenia (`content/traffic-rows.ts`). Nowe `patrolOn` korzysta tylko z pól tabeli i zastępuje `patrolAt` w `police-call-system`. Rewiry i miejsca patroli są równe main.

**U1, U2.** Kafel 4,9 m od chunka wchodzi do pierścienia, a 5,1 m nie; mutacja `reach = 0` jest czerwona. Łańcuch `then` ma dwa skoki; mutacja „jeden skok” jest czerwona. `isNode`/`isEdge` przyjmują tylko całkowite id i trasy >= 0 (uwaga z v1556).

Wzorzec: World Partition (strumieniowanie w pierścieniu) z domknięciem po grafie; tabele pieczone pod testem równości (ADR-0115).

**Liczby.**
- Tabela tras: 26 617 → 28 159 B (gzip 6017 → 6439).
- Paczka `main` bez zmian, `settings` +0,66 kB.
- Skan: 4809 → 4809.
- Złoty hash bez zmian. hashes:check i tables:check zgodne. scan:diff bez nowych miejsc.
- test:rerun: 4786 testów zielonych. Sondy mutacyjne: 19 z 19 czerwonych.

**Niesprawdzone:** gra nad samym pierścieniem w czasie rozgrywki. Wezwanie policji i A* nadal czytają punkty tras, co zostaje na krok systemów ruchu.

Przegląd: topography-curator (dane mapy, `tools/osm-import`) i change-verifier (sim).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
