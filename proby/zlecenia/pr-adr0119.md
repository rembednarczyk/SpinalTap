## Co
ADR-0119 „Zasada śmierci postaci i ciał” według decyzji użytkownika z 6.12 (docs/decyzje.md): plan E0–E6 i E1 opisany do zlecenia. Zastępuje decyzję 3 i §5 ADR-0075 (dopisek pod statusem ADR-0075). Wiersz w README ADR-ów, dopisek w backlogu (pozycja 6).

## Etapy
- E0: renderer trzyma zwłoki, które zostają w symulacji (`Transform.dead`), przed E1.
- E1: zwłoki po każdej śmierci (przyczyna, krok śmierci, „zabił gracz”), nowa wersja zapisu z migracją, tymczasowy limit 12, świadoma zmiana złotego hasha.
- E2: usuwanie tylko poza kadrem (uśpienie chunka albo > 45 m; > 10 w promieniu 25 m; pula 32/24).
- E3: łup na ciele i torba po zniknięciu nieprzeszukanego.
- E4: zamrażarki i bagażniki; schowanie ogłuszonego to zabójstwo.
- E5: wyjątki fabularne i wystrój. E6: odrodzenie gangów.

## Rozbieżności backlogu z kodem
Renderer zwalnia rig po 7,35 s (ADR-0075 §5 nie zbudowany); chowanie ciał już działa (16 kryjówek, ADR-0065); zapis globalny, nie per kafel.

## Pytania do użytkownika
W ADR, z propozycjami (ogłuszeni po uśpieniu chunka, pula 32/24, przeszukanie i podniesienie na jednym klawiszu, powrót gangów).

Tylko dokumentacja.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
