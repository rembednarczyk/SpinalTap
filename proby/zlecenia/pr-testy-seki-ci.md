## Testy modelu i kroju Seki działają w CI (G-2397, G-2399)

Dla gracza nic się nie zmienia: krój, model i figura są te same.

**G-2397.** Maszyny CI nie mają scipy, więc testy kroju były pomijane, a wynik zielony. Nowa praca „Models in Python” instaluje numpy, scipy i Pillow (wersje z sumami) i uruchamia te testy. Brak biblioteki daje czerwony wynik. Praca rusza po zmianie `tools/blender`, `tools/animations`, modeli albo `ci.yml` oraz co noc; w innych PR-ach jest pominięta i nie blokuje scalenia. Mutacje na GitHubie dostają te same biblioteki.

**G-2399.** Siedem miejsc kroju ma testy z obu stron: 22 z 22 mutacji pada (`docs/mutacje/g2399.json`).

**Dowód.** Kroki pracy na czterech maszynach GitHuba są zielone, 136-168 s bez przygotowania ([przebieg](https://github.com/rembednarczyk/SpinalTap/actions/runs/53328738911)). Ze starym testem bluzki z e8f00e775 i bez bibliotek wynik jest czerwony ([przebieg](https://github.com/rembednarczyk/SpinalTap/actions/runs/53325854068)).

**Poza CI, do decyzji.** Porównanie `seki.vrm` z budową bajt w bajt. Trzy maszyny GitHuba z AVX-512 dały plik gry, czwarta (EPYC 7763, bez AVX-512) plik z 3 trójkątami włosów więcej i 5 normalnymi różnymi o 3e-17.

**Nie sprawdzono.** Samej pracy w `ci.yml` (kroki szły przez narzędzie mutacji) i zmiany w `mutate.yml`, która zadziała po scaleniu. Testy z Blenderem są nadal pomijane.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
