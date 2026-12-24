# ADR-0142 C0 i C1: podział toon-shader i cieniowanie arkuszowe za ?shading=sheet
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. ADR: docs/adr/0142-cieniowanie-arkuszowe-postaci.md w worktree /home/user/SpinalTap/.claude/worktrees/rejestr-1374 (tylko odczyt).
Warunek startu: PR z ADR-0132 E0 scalony (linia discard, G-493, G-2006). Dwa osobne PR-y na dwóch gałęziach: refactor/adr0142-c0-podzial-shadera (obraz bez zmian), potem feat/adr0142-c1-cieniowanie na niej.
Punkt wyjścia: próba w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/cien/engine (porównaj src.orig i src), raport /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/cien/raport.md, uwagi kontroli w ADR-ze. Przenieś i uporządkuj, usuń przełącznik próby (__cien, __r2) i poprawkę Kaito (jest w E0).
Warunki przyjęcia: sekcja „Test przyjęcia”, wiersze C0 i C1. Każdy próg testowany z obu stron i dwie mutacje. Bez parametru 0 różnych pikseli.
Poza zakresem: strojenie (C2), film (C3), nowe migawki, włączenie dla gracza.
Kolizje: ADR-0125 4b2a (packages/engine), ADR-0132 E2b. Raport /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0142-c1-raport.md, opisy PR-ów /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-0142-c0.md i /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-0142-c1.md.

## Dopisek 22.12 (obrys światłem)
Obrys światłem robi szare plamy w kroku i pod pośladkami w ruchu, także u innych postaci. Gotowa próba łatki powstaje w `gen22/stroj/spodnie-2/obrys.diff` w scratchpadzie orkiestratora. Jeśli plik istnieje, uwzględnij go w docelowym cieniowaniu z testem; jeśli nie, zgaś obrys w zagłębieniach i cieniu własnym samodzielnie. Nowa Seki wchodzi do gry razem z tym cieniowaniem.
Dopisek 22:10: łatka jest gotowa i oceniona. Bierz `gen22/stroj/spodnie-2/obrys_po.diff` (dzisiejsze cieniowanie) i część shaderową z `obrys-docelowe_po.diff`; `ramiona_po.diff` (pole `armsOut` w manifeście) należy do ADR-0132 E8s, tu go nie ruszaj. Opis i pomiary: `raport.md` obok. Sprawdź: noc i czarne spodnie (Mori, Kurosawa, Kaito nie mogą się zlać z ziemią), tłum z płaskich ścianek, miasto bez zmiany pikseli, koszt klatki.

Dopisek 23.12: C4 (włączenie) nie czeka na użytkownika, gdy niezależna ocena da co najmniej 7/10 w każdym punkcie; film i przełącznik zostają.
