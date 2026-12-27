Naprawia: G-1973, G-1974, G-1975, G-1976

W aucie, przy wsiadaniu i wysiadaniu Seki nie wykona zrywu ani ciosu. W skoku i w spadaniu nie wsiądzie do auta, więc obrażenia od upadku zostają. Na leżaku w kinie siada na swoim miejscu.

## Przyczyna i zmiany
Akcje na nogach nie pytały, czy Seki stoi na nogach. Mówi to teraz jedna funkcja `offHerFeet` w `on-foot.ts`: od naciśnięcia wsiadania do końca wysiadania i na leżaku kina.
- **G-1973** (zryw): `canDash` pyta `offHerFeet`. Zryw zaczęty tuż przed wsiadaniem kończy się razem ze swoją nietykalnością, a czas odnowienia biegnie dalej.
- **G-1974** (upadek): `inFlight` zatrzymuje wsiadanie i podpowiedź auta do lądowania. Krawężnik, schody, pochyłość i zeskok do 0,35 m nie są lotem. Po wyższym zeskoku klawisz działa od następnego kroku po lądowaniu. Z podciągania i z drabiny wsiada się jak dotąd.
- **G-1975** (ciosy): `meleeSystem` pyta `offHerFeet`, więc zamach zaczęty przed wsiadaniem też nie trafia. Atak trzymany przy wyjściu z auta albo wstaniu z leżaka jest zjedzony, dopóki gracz nie puści przycisku (`lockAttack`). Dotyczy to też spustu pistoletu trzymanego przy wysiadaniu.
- **G-1976** (leżak): `sitDown` woła `endOnFoot`. Biletu nie kupi się w locie, bo siadanie kasowałoby upadek tak jak w G-1974.

## Liczby
- nietykalność po zrywie za kierownicą: 0,3 s, teraz 0;
- upadek z 12 m z klawiszem wsiadania: 0 obrażeń, teraz 80, tyle co bez auta;
- odległość od leżaka po podciąganiu: 3,6 m, teraz 0.

Strzelanie z okna auta, klakson, leczenie, przeładowanie, hacki i przyspieszenie refleksu działają w aucie jak dotąd.

Symulacja przechodzi złoty hash bez zmian. Zapis i budżety bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
