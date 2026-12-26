Zdjęcia na maszynach GitHuba rozkładają się po równo (dalszy ciąg #2098, ADR-0143).

- Pierwszy przebieg dał jednej maszynie sześć kadrów (13 min), a cztery z ośmiu maszyn nie pracowały. Teraz lista dzieli się przed wysłaniem: przy ośmiu maszynach i ośmiu kadrach każda robi jeden, skrypt pomiaru ma osobną.
- Instrukcja dostała czasy z pomiaru: różnice między maszynami GitHuba są nawet trzykrotne, więc do prób służy mniejszy kadr.

**Sprawdzone.** 14 testów `tools/zdjecia`, typy, lint. Trzy przebiegi na GitHubie poprzednią wersją: wróciło 30 zdjęć z 30 i cztery skrypty z pięciu (piąty przekroczył limit 20 minut). **Niesprawdzone przed scaleniem:** nowy podział na żywo, bo workflow bierze narzędzie z main.

Gracz nic nie widzi.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
