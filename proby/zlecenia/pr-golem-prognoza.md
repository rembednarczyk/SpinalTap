## Prognoza pogody w oknie czekania (ADR-0137 E1, wyróżnik 1)

**Gracz widzi:** w oknie czekania pasek następnych 24 godzin z pogodą. Dla wybranej godziny wiersz mówi, jaka będzie pogoda, do kiedy potrwa oraz ile procent zwykłego zasięgu zostaje strażnikom ze wzroku i słuchu, np. „05:00: mgła do 09:55, wzrok strażników 50%, słuch 100%”. Zmysł osłabiony do 70% lub mocniej jest wyróżniony w wierszu i kreską na pasku; legenda mówi, co kreska znaczy.

**Pasek jest suwakiem:** godzinę wybiera się na nim stuknięciem albo przeciągnięciem (pole 52 px), także strzałkami, padem i przyciskami − i +. Podziałka pokazuje 00:00, 06:00, 12:00 i 18:00.

**Jak działa**
- `skyAt(ziarno, zegar)` w `core` liczy pogodę i oba udziały. Czyta je krok symulacji i prognoza, więc prognoza się sprawdza. Wzory wzroku i słuchu przeszły z `sim` do `core` bez zmiany działań.
- Prognoza to 289 odczytów co 5 minut gry, liczonych raz przy otwarciu okna. Nie jest zapisywana.
- Obiecujemy pogodę i jej skutek, o patrolach okno milczy. Nagłówek to „Prognoza” / „Forecast”, nazwę „Golem” wprowadzi ADR-0135.
- Karta okna mieści się w 400 px szerokości (była szersza o 12 px) i na telefonie z paskiem adresu, 806 × 271, bez przewijania (251 px wysokości). Na tak niskim ekranie znika nagłówek „Prognoza” z legendą.

**Bez zmian:** reguły symulacji, zapis i złote hashe.

**Znane granice (z ADR-u):** koniec pogody jest podany z dokładnością do 5 minut gry, czyli 5 sekund grania.

**Testy**
- `core/test/forecast.test.ts`: 1000 kolejnych godzin na ziarnach 1, 7 i 2024 zgodnych z `weatherAt`, granice 0 i 24 h, przejście przez północ.
- `app/test/wait-forecast.test.ts`: czekanie 1, 8 i 24 h na trzech ziarnach, porównane z tym, co czyta symulacja; to samo po wczytaniu zapisu i przy kolejnych otwarciach okna w jednej sesji.
- `ui/test/wait-window.test.tsx`: suwak, przyciski i strzałki przesuwają znacznik i wiersz, dotyk paska z zaokrągleniem do pełnej godziny, podziałka, próg 70% z obu stron, teksty pl i en.
- `e2e/wait-window.spec.ts`: 806 × 271, 800 × 370, 667 × 375 i okno 400 px na komputerze (telefon pionowo gra prosi o obrócenie), każda z 24 godzin po polsku i angielsku. Spec ładuje najlżejsze miasto, bo sprawdza samo okno.
- Mutacje: `docs/mutacje/adr0137-e1.json` i progi automatyczne, 33 z 33 padają.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
