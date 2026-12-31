feat(engine): szyldy i drobne przedmioty wzorcowej ulicy (ADR-0143 F3)

**Dla gracza, z `?look=full`:** na Krakowskiem od kliniki po wylot deptaka wisi 19 pionowych neonowych szyldów po obu stronach, z własnym światłem i poświatą na murze. Litery NEON KOI są grubsze, a widziane z ponad 15 m rosną do 17 cm. Kurtyny w głębi mają też zieleń i magentę, na telefonie rysuje je po jednej płaszczyźnie z prętami.

**Także bez parametru (zwykłe błędy):** butla przy RAMEN i torba Ume nie świecą, płotek ogródka jest stonowany, tablica lokalu nie wystaje spod neonu RAMEN. Hologram 24 H z rogu kliniki znika tylko z `look=full`.

**Dowód:**
- arkusz wzór | przyjęty | po poprawkach: `S/pm/fszyldy/ark-koniec.png`
- testy: `street-blades`, `rod-sheets`, `plate-room`, `street-trifles`, `koi-far-tube`, `koi-sign`, `neon-curtain`, `facade2077-cell`
- mutacje: `docs/mutacje/adr0143-fragment-szyldy.json`, @MUT@
- koszt (`S/pm/fszyldy/ci6`): @KOSZT@

**Nie sprawdzono:** prawdziwego telefonu ani karty graficznej (zdjęcia i czasy z renderera programowego), pełnego e2e; zmiany bez parametru mogą ruszyć wzorce z ogródkiem albo RAMEN w kadrze.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
