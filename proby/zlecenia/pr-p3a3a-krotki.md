Pod `?look=elewacje` (najlepiej `?look=full,elewacje`) czternaście kamienic Krakowskiego dostaje ściany z wizji: tynk malowany pędzlem, wypukłą sieć lubelską między oknami, ślady wieku do starej cegły (wariant 2 wybrany przez użytkownika 28.12) i elektronikę wpuszczoną w mur. Bez `elewacje` gra się nie zmienia. ADR-0143 P3a-3, porcja a.

**Klatka z `elewacje` jest droższa.** Maszyny GitHuba bez karty graficznej, wobec main: `high` +11–14%, `medium` +12–13%, `low` +33–36% (wcześniejszy pomiar `low` na innej maszynie: +20%). Na telefonie i prawdziwej karcie nie zmierzono, a przed włączeniem dla gracza trzeba.

## Dowód
- Obraz przyjęty w niezależnej ocenie: 7,5–8,5 w pięciu punktach.
- Mutacje: `docs/mutacje/adr0143-p3a3a.json`, 874, zgodne na maszynach GitHuba ([34](https://github.com/rembednarczyk/SpinalTap/actions/runs/52401169084), [830](https://github.com/rembednarczyk/SpinalTap/actions/runs/52401637291), [18](https://github.com/rembednarczyk/SpinalTap/actions/runs/52407697779), [ostatnie trzy](https://github.com/rembednarczyk/SpinalTap/actions/runs/52413108435)). Cztery z nich mają przejść, bo dziś nic nie zmieniają.
- Bez `elewacje` tekst shaderów i siatki są te same co na main.
- Przypadek testu dłoni Kurosawy z #2162 przekraczał próg czasu nowych testów (10,1 s z 10), więc chód i bieg są osobnymi przypadkami; treść bez zmian.
- Trzy ostatnie testy (rama pola gaśnie z daleka, brzeg cegły ma szerokość piksela) doszły po ostatniej kontroli kodu, z jej listy.

## Znane wady, na porcję c
Neon Koi w dzień w cieniu jest ciemny i płaski; cegła Ramen nocą za ciemna; na `low` ciemne plamy pod gzymsem Plastra; okno kanału z daleka daje kolorowe piksele. Dziesięć miejsc bez testu, w których zmiana kodu nie daje dziś różnicy na 14 domach.

## Nie sprawdzono
Telefonu, prawdziwej karty graficznej, wyglądu z `farba`, wszystkich 14 domów z bliska.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
