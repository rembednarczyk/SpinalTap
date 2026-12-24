# G-2017: palce dłoni z klipów i odprężona dłoń w spoczynku
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Wpis: rej.py show G-2017 w /home/user/SpinalTap/.claude/worktrees/rejestr-1374. Pomiar źródeł: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/palce/pomiar-klipow.txt, skrypt /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/palce/pomiar.ts (kopiuj do tools/animations/src tylko na czas uruchomienia).
Worktree: /home/user/SpinalTap/.claude/worktrees/palce, gałąź fix/g2017-palce-z-klipow (od a9e7b052), zależności zainstalowane. Klipy: /root/mixamo (tylko odczyt, tylko w tym kontenerze).
Zgłoszenie użytkownika: „model ma stałe wyprostowane palce dłoni [...] powinny być raczej odprężone i reagować na akcje bohaterki”.
## Przyczyna (sprawdzona)
tools/animations/src/import.ts bierze z dłoni tylko nasadę środkowego palca. packages/engine/src/renderer/character-animation.ts:135 (relaxHands) ustawia rig.fist na 0, a finger-curl.ts apply(0) to poza bazowa modelu, proste palce.
## Cel
1. Import zapisuje zgięcie pięciu palców każdej dłoni (0 poza bazowa, 1 pięść) z klatek klipu; klipy ze stałą dłonią mają jedną wartość. Złoża do tabeli tylko tyle, ile trzeba: przyrost najwyżej 60 KB w pliku i 15 KB po gzip, wartości zaokrąglone, rzadsze klatki, jeśli różnica jest poniżej 5 stopni.
2. Silnik gra te wartości we wszystkich klipach (stanie, chód, bieg, kucanie, skok, walka, unik, kopnięcia, telefon, drabina, auto, ranna, wybudzenie, leżenie) i płynnie miesza je przy zmianie klipu. Palce nie skaczą: najwyżej 25 stopni na klatkę przy 60 kl./s.
3. Gdzie ruch liczy silnik bez klipu, dłoń jest odprężona: palec wskazujący najmniej zgięty, mały najbardziej, lekko inaczej lewa i prawa; w bieg przechodzi w luźno zamkniętą. Nieprzytomni i martwi: wiotka, półotwarta.
4. Reakcje na czynności zostają albo się poprawiają: chwyt broni krótkiej, długiej i białej, palec na spuście, gołe pięści, drabina, kierownica, telefon w dłoni, chwycenie przeciwnika, rozmowa z gestem. Chwyt przedmiotu ma pierwszeństwo przed klipem: przedmiot nie wypada z dłoni ani w nią nie wchodzi bardziej niż dziś. Dłonie w FPP (fpp-hands) mają własne pozy i zostają bez zmian obrazu.
5. Wszystkie postacie z modelami VRM, też dzieci (palce to nie budowa ciała). Tłum z daleka i postacie poza kadrem bez kosztu; FingerCurl ma nadal pomijać pracę, gdy nic się nie zmieniło (kwantyzacja klucza).
## Dowód
- Test najpierw pada: seki.vrm i civilian.vrm w staniu, chodzie i biegu mają zgięcie palców zgodne ze źródłem do 15 stopni sumy na palec; dziś 0. Testy reakcji z punktu 4, skoku palców, rozmiaru tabeli i tego, że chwyt broni się nie zmienił. Mutacje w obie strony.
- Symulacja, zapis i złoty hash bez zmian.
- Arkusz przed i po, /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/palce/ark-przed-po.png: zbliżenie dłoni i cała postać; stanie, chód, bieg, rozmowa, garda, cios, telefon, drabina, kierownica, pistolet; Seki dziś, nowa Seki (/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/spodnie-2/seki_po.vrm), civilian, Kaito. Obejrzyj go i popraw, co widać (skręcony kciuk, palce w dłoni, wachlarz).
- Koszt: czas aktualizacji 30 postaci przed i po, pary; wzrost najwyżej 5%.
Kolizje: #2027 (manifest.json, model-library.ts, wejdzie pierwszy), G-2011 (dłoń w ubraniu, następna paczka: nie zmieniaj ramion), 0125 4b2b1 (tools/animations, zacznie po tej pracy).
Bramki: VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 timeout 3500 pnpm gates, w tle; changelog.d, plik mutacji docs/mutacje/g2017.json; najwyżej jeden spec e2e. Bez pusha. Maszyna: 4 rdzenie i kilka innych agentów: jedna przeglądarka naraz, bez pkill i killall.
Opis PR-a: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-g2017.md („Naprawia: G-2017”), raport /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/palce/raport.md.
