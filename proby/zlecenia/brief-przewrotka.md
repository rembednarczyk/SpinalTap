Zbuduj przewrotkę-unik (decyzja użytkownika z 17.12).

Działanie:
- Gracz wciska kucnięcie w biegu, a Seki robi przewrót w kierunku biegu, ok. 3 m.
- W trakcie przewrotu sylwetka jest niższa (trafienia i widoczność jak w kucu albo niżej).
- Na początku przewrotu jest krótkie okno bez trafień (propozycja ok. 0,25 s; dobierz i uzasadnij).
- Potem jest cooldown, zanim przewrotkę da się powtórzyć.
- Przewrót kończy się w kucu albo w biegu, zależnie od tego, czy gracz dalej trzyma kucnięcie.

Klipy Mixamo:
- „falling to roll” w /root/mixamo/Action Adventure Pack (1)/. Przytnij go do samego przewrotu, bez spadania.
- Alternatywa: „standing dive forward” w /root/mixamo/Pro Longbow Pack/.
- Klipy dodajesz tym samym torem co inne klipy Mixamo (tools/animations, docs/animacje-mixamo.md). Biodra nie mogą skakać między klatkami (wzorzec: testy skoków bioder z crouch-clips.test.ts).

Granice:
- To nowa mechanika w sim (stan ruchu, okno bez trafień, cooldown). Najpierw napisz krótki ADR, numer weź jako następny wolny w docs/adr. Jeśli trzeba nowej komendy albo zdarzenia w core/src/{commands,events}, opisz je w ADR.
- Kolejność systemów ustawiasz tylko w `createSystems()`.
- Bez Math.random i Date.now w sim.
- Złoty hash się zmieni. Nie zapisuj go: zgłoś stary i nowy oraz przyczynę. Zatwierdza go orkiestrator po weryfikacji.
- Tekst dla gracza tylko w i18n/{en,pl}. Plik w changelog.d/.
- Dowód: test pada bez zmiany, przechodzi z nią. Testy:
  - przewrót o ok. 3 m;
  - okno bez trafień (trafienie w oknie nie rani, tuż po nim rani);
  - cooldown;
  - kucnięcie w miejscu nadal daje kuc, a nie przewrót.
- Bramki: `pnpm gates --pelne` dla pakietów, które zmienisz (lekcja: test:related nie łapie wszystkiego).

Kandydaci animacji: jeśli znajdziesz lepszy klip, wpisz go w raporcie w sekcji „Kandydaci animacji”.

Zasady:
- tylko nowe commity, bez amend i reset; nie pushujesz;
- pnpm exec, nie npx; testy z korzenia worktree;
- czytasz deklaracje, nie pliki (`pnpm kod`, `pnpm adr`);
- bez `git add -A`, gdy bramka chodzi w tle;
- jedno czekanie trwa najwyżej 270 s; przebieg ma ok. 100 tur;
- nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”.

Raport do 2500 znaków: commity, bramki, hash, kandydaci animacji, czego nie sprawdzono.
