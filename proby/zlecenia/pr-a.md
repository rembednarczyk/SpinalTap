Zapis zrobiony w wagonie metra wczytuje się w wagonie. Wraca ekran jazdy z postępem i dźwięk wagonu, a renderer dostaje `setMetroRide` z celem i resztą czasu jazdy. Dzięki temu nazwy tablic i kolejka przebudowy komórek liczą się od peronu celu (ADR-0115, §5, „Wczytanie zapisu z wagonu”).

- Odjazd, przyjazd i wczytanie idą tą samą drogą przez `MetroController`. Kontrakt `RenderPort` się nie zmienia.
- G-1048: komentarz „zapis z wagonu wczytuje się na peronie” był nieaktualny, bo symulacja i tak wczytuje jazdę. Poprawka G-1048 dotyczy dźwięku wagonu i dalej działa.
- Wzorzec: Memento (GoF). Stan jazdy wraca z zapisu, a widok odtwarza się tym samym zdarzeniem co przy odjeździe.

Test `metro-load-session` (sesja z fałszywym `RenderPort`, ok. 2,5 s) pada bez zmiany. Bramki zielone: app 709 testów, `tools/code-health`, build. Wpis w `changelog.d`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
