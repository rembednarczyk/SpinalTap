Naprawia: G-2190, G-2191

Błąd w rysowaniu jednej części interfejsu zdejmuje tylko tę część, a nie całą stronę z HUD-em i menu pauzy.

- **Okno**, które padło, zamyka się i oddaje sterowanie. **HUD i komunikaty** próbują wrócić 3 razy co 1 s, potem dopiero w nowej grze albo po wczytaniu.
- **Sterowanie dotykiem** ma te same 3 próby (ok. 3 s, wtedy bez przycisku pauzy), a po nich zostaje sam przycisk pauzy.
- **Tytuł, wczytywanie i śmierć** po 3 próbach dają okno z przeładowaniem strony.
- **Autozapis** czeka na całą klatkę narysowaną po kroku, który o niego poprosił, więc stan, którego nie da się narysować, go nie nadpisuje. Tak samo po przerwanym poleceniu i po zatrzymaniu gry. Zapis ręczny bez zmian.
- **Karta rozliczenia** w oknie z myszą do 500 px wysokości pokazuje treść (nad rozmową całą, w grze i metrze 55–85 px), strzałki ją przewijają i dochodzą do komunikatu o nowej mapie. A na padzie naciska tylko ten komunikat, a nie okno pod nim.

## Dowód
Mutacje `docs/mutacje/interfejs-po-bledzie.json` 71 z 71, testy `app` i `ui` 2286 z 2286, próby w Chromium z podstawionym błędem w oknach, HUD-zie, dotyku i obrazie miejsca. Niezależna kontrola: przyjęte.

## Znane
- Pauza, która pada na stałe, wraca do gry i menu jest wtedy nieosiągalne.
- Granice przy przejeździe i komunikacie o mapie nie mają testu.
- Okno padające w chwili otwarcia przy zablokowanym wskaźniku może skończyć się menu pauzy.
- W swobodnej grze pad nie zamyka karty (znika po 15 s).

## Nie sprawdzono
Prawdziwego telefonu i pada.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
