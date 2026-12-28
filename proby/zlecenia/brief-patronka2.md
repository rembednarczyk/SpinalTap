# Patronka na klinice, szkice 2: postać z gry z modyfikacjami ciała (ADR-0143 P4)
Zasady: /tmp/claude-0/s/999399459739/scratchpad/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Poprzednie szkice: S/pm/p4/{patronka.png,raport.md,robocze/}, zlecenie S/brief-0143-p4.md.
**Użytkownik, 28.12:** „Patronka - do przerobienia na mniej bajkową (bardziej jak postać z gry) i z modyfikacjami w ciele”.

## Co ma być inne
- **Postać z gry, nie ilustracja.** Weź prawdziwe ciało dorosłej kobiety, twarz i włosy z generatora i modeli gry (`tools/blender/characters`, S/0132-e4/mori-po.vrm, S/gen22/katalog/partia1/glb, S/gen22/stroj; umiejętność generator-postaci), ustaw pozę i dopiero z tego zrób bryłę. Proporcje, twarz i ubranie jak u postaci stojących na ulicy obok. Znikają: czapka z goglami, peleryna superbohaterki, rumieniec i uśmiech z bajki, szeroka sylwetka bez szyi i talii.
- **To osobna osoba:** nie Mori ani Seki. „Bronka od szwów”, ok. 45-55 lat, zmęczona i skupiona twarz, włosy krótkie albo spięte, siwe pasmo. Roboczy fartuch chirurga z wysokim kołnierzem i podwiniętym albo odciętym rękawem, tak by modyfikacje było widać. Płaszcz tylko, jeśli czyta się jak ubranie z tej gry.
- **Modyfikacje ciała (styl „ghost in the shell”, widoczne z 10 m):** główna to ręka chirurga: proteza od łokcia lub barku z rozłożonymi palcami-narzędziami, igłą i świecącą nicią. Do tego dwie lub trzy z: soczewka w miejscu oka albo na skroni, gniazda na karku i szyi z przewodami, szwy na odsłoniętym barku lub szyi zszyte świecącą nicią, panel na obojczyku. Korzystaj z kształtów katalogu (S/gen22/katalog/katalog.md, S/pokaz-mod/*.png). Bez krwi, ran i odsłoniętego ciała na pokaz; bez broni; bez wyśmiewania niepełnosprawności: proteza to jej narzędzie pracy.
- Nie święta z ołtarza: bez aureoli i złożonych rąk. Świecąca nić łączy ją z murem: może biec do pęknięcia tynku i je zszywać (pomysł z wizji, elewacje.js `klinika`).

## Wersje (trzy, ta sama postać)
1. **Rzeźba przyścienna** z blachy i żywicy, bez kapliczki z łukiem: postać wychyla się ze ściany, ręka z igłą nad ulicą.
2. **Płaskorzeźba w ramie technicznej** (stalowa rama, przewody, lampa zabiegowa), płytka, najmniejszy występ.
3. **Mural z elementami świecącymi**: twarz i ręka na całe wolne przęsło, neonowa nić i soczewka wystają z malunku. Najtańszy w trójkątach.
Jeśli któraś wypada wyraźnie źle, pokaż ją raz i napisz dlaczego.

## Miejsce i liczby
Klinika w67499277, trzecie przęsło, piętra 2-3. Z pierwszej oceny: rynna przy x ok. 327, wsporniki gzymsu x 325,35 i 325,95 na y 11,62-11,69, goły kabel dotyka (324,67; 7,83; -73,09). Podaj, które okna zasłania i czy da się żadnego nie zasłonić. Limit: 2,5 tys. trójkątów, światło 2 % ściany razem z reflektorkami, prawdziwe światło gry bez ręcznego rozjaśniania; gdy trzeba reflektorka, narysuj go i dolicz.
## Obrazy
Modele w żywej grze, jak poprzednio (robocze/{lib,wstaw,kam}.mjs; `?look=full,elewacje`, 22:00 w deszczu, 13:00): 10 m, 40 m w prawdziwym kącie kamery gry i obok powiększenie z podpisem, z chodnika pod kliniką, zbliżenie na twarz i na rękę. Obok jednego kadru wstaw dla porównania postać z gry (Mori albo Sachiko), żeby było widać tę samą kreskę. Sprawdź, czy twarz czyta się jako dorosła kobieta i czy z 10 m od razu widać modyfikacje.
Wynik: S/pm/p4/patronka2.png (szer. do 2400 px, podpisy po polsku, czytelne na telefonie), S/pm/p4/raport2.md do 1500 znaków z rekomendacją. Bez zmian w repo, bez pusha. Ciężkie polecenia przez /home/user/bin/seki-heavy, najwyżej jedna przeglądarka, bez broni i bez zmian w cudzych worktree.
