Naprawia: G-2185, G-2186, G-2188

Radiowóz jadący na wezwanie nie wjeżdża już w drzewo przy krawężniku na Szkolnej i Niecałej, w słupki na końcu Cichej ani w latarnie na trzech ciasnych skrętach.

- **Krawężnik (G-2185):** zjazd zostawia bryłom mapy, także płotom, tyle miejsca co oś pasa z #2165. Gdzie go brak, wóz staje na pasie, a załoga wysiada.
- **Koniec Cichej (G-2186):** droga zawraca tam w punkcie, a wóz objeżdżał go łukiem do 4 m. Teraz staje i obraca się w miejscu (ok. 130-165 stopni w 4,4-5,6 s), a resztę skrętu dojeżdża.
- **Skręty (G-2188):** róg nosa wychodził 1,6 m od osi. Wóz odsuwa się od bryły do 0,7 m. W pościgu za Seki skręca jak dotąd; tylko zjazd do krawężnika na końcu drogi omija bryły także tam.

| Przejazdy | Z uderzeniem przed | po |
|---|---|---|
| Szkolna i Niecała, 12 ziaren | 74 z 96 (862 kJ) | 0 |
| Trzy łączniki | 11 z 12 | 0 |
| Cicha, 4 ziarna | 12 z 12 (76 kJ) | 3 (1,9 kJ) |

Przyjazd na 12 zwykłych wezwaniach: -0,1 %. Złote ślady bez zmian. Mutacje 58 z 58, testy bez poprawki padają (`pnpm dowod`). `pnpm gates` 7 z 7 przed scaleniem z main (#2170, same narzędzia); po scaleniu liczy CI.

**Zmieniony test:** `police-parked-street` liczył obrót w miejscu jako postój za autem; teraz postój to auto, które ani nie jedzie, ani się nie obraca. Próg 3 s zostaje.

**Zostaje:** na Cichej (S 158) wóz w jednym z 4 ziaren ociera się o ścianę na zawrotce (0,6 kJ). To miejsce z G-2187 (układ pasa), którego ten PR nie domyka. Gdy Seki stoi nieruchomo tuż za punktem zawracania na wprost wozu, radiowóz czeka przy niej, aż się odsunie (2 z 30 sprawdzonych ustawień; dawniej ją objeżdżał).

Nie sprawdzono: e2e (CI) i jazdy w przeglądarce.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
