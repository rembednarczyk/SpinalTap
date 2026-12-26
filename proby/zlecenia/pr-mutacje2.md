Mutacje na GitHubie (#2096) nie zostawiają już gałęzi po każdym przebiegu.

Pierwszy prawdziwy przebieg pokazał, że serwer git sesji odmawia usuwania gałęzi (403), więc `mutacje/<znak>` zostawałaby na zawsze. Teraz wszystkie commity idą na jedną stałą gałąź `proby/mutacje`: nowy czubek ma za rodziców stary czubek i badany commit, więc każdy zapis to przewinięcie do przodu. Dwa przebiegi naraz się nie gubią: odrzucony zapis powtarza się na nowym czubku.

**Sprawdzone.** Test na prawdziwych repozytoriach z zakazem kasowania i nadpisywania; przebiegi na GitHubie: 24 mutacje na 5 maszynach w 4 min 23 s, wszystkie zgodne.

Gracz nic nie widzi.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
