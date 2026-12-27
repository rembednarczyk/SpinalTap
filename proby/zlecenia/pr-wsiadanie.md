Naprawia: G-1973, G-1974, G-1975, G-1976, G-2124, G-2125

W aucie, przy wsiadaniu i wysiadaniu Seki nie wykona zrywu ani ciosu. W skoku i w spadaniu nie wsiądzie do auta, więc obrażenia od upadku zostają. Na leżaku w kinie siada na swoim miejscu.

## Przyczyna i zmiany
Akcje na nogach nie pytały, czy Seki stoi na nogach. Mówi to teraz jedna funkcja `offHerFeet` w `on-foot.ts`: od naciśnięcia wsiadania do końca wysiadania i na leżaku kina.
- **G-1973** (zryw): `canDash` pyta `offHerFeet`. Zryw zaczęty tuż przed wsiadaniem kończy się razem ze swoją nietykalnością, a czas odnowienia biegnie dalej.
- **G-1974** (upadek): `inFlight` zatrzymuje wsiadanie i podpowiedź auta do lądowania. Krawężnik, schody, pochyłość i zeskok do 0,35 m nie są lotem. Po wyższym zeskoku klawisz działa od następnego kroku po lądowaniu. Z podciągania i z drabiny wsiada się jak dotąd.
- **G-1975** (ciosy): `meleeSystem` pyta `offHerFeet`, więc zamach zaczęty przed wsiadaniem też nie trafia. Atak trzymany przy wyjściu z auta albo wstaniu z leżaka jest zjedzony, dopóki gracz nie puści przycisku (`lockAttack`). Dotyczy to też spustu pistoletu trzymanego przy wysiadaniu.
- **G-1976** (leżak): `sitDown` woła `endOnFoot`. Biletu nie kupi się w locie, bo siadanie kasowałoby upadek tak jak w G-1974.
- **G-2124** (chwyt z fotela): klawisz wsiadania wysyła też chwyt i podnoszenie ciała, a oba nie pytały `offHerFeet`. Teraz z auta i leżaka nie ma ani celu, ani chwytu.

## Liczby
- nietykalność po zrywie za kierownicą: 0,3 s, teraz 0;
- upadek z 12 m z klawiszem wsiadania: 0 obrażeń, teraz 80, tyle co bez auta;
- odległość od leżaka po podciąganiu: 3,6 m, teraz 0.

Strzelanie z okna auta, klakson, leczenie, przeładowanie, hacki i przyspieszenie refleksu działają w aucie jak dotąd.

**G-2125** (test, nie gra): scena nocnych reflektorów w `npr-perf.spec.ts` czasem nie znajdowała auta, bo wynik zależał od liczby kroków przed zamrożeniem. Gracz trafia teraz na aleję w kroku skoku na 22:00; w symulacji 21 z 21 liczb kroków daje te same auta w tych samych miejscach. Kafle alei scena wczytuje tuż przed przejściem, bo krok daleko od nich je zwalnia; lokalnie w grze 2 na 2 z migawką.

## Dowód
- Testy `off-her-feet` i `ck-cinema` padają bez zmiany i przechodzą z nią; niezależna kontrola przyjęła G-1973 do G-1976. G-2124 i dwa testy uzupełniające doszły po niej.
- Mutacje: 18 z 18 pada, cztery nowe idą na GitHubie.
- `pnpm gates` 7/7 przed testami uzupełniającymi i G-2124; po nich `off-her-feet`, typy `sim` i lint. Resztę sprawdza CI.
- Niesprawdzone: gra w przeglądarce, metro w locie (`travelMetro` nie pyta o lot, znane z kodu).

Symulacja przechodzi złoty hash bez zmian. Zapis i budżety bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
