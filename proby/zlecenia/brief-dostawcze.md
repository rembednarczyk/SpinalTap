# Poranne auta dostawcze na deptaku przejeżdżają przez donice, ławki i pomniki (G-2224)
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/dostawcze, gałąź fix/dostawcze-bryly z origin/main 350b5dfb7. Praca LEKKA: symulacja i dane tras, jedna przeglądarka tylko do zdjęć na końcu, przez seki-heavy.

## Stan
Lista `LEFT` w `tools/glitch-scan/test/lane-clear.test.ts`: 27 brył na pasach aut dostawczych (Krakowskie Przedmieście 12, Archidiakońska 7, Szambelańska 3, Karmelicka 2, Jezuicka 2, Grodzka 1) i 2 na wjeździe i wyjeździe Alchemii P-1. Auta jadą osią ulicy z OSM z prędkością 3,5 m/s, bez fizyki, a na osi stoją donice, ławki i pomniki.

## Zakres
1. **Linia przejazdu dla dostawy.** Auto dostawcze dostaje własną łagodną linię między bryłami: odchyla się od osi tyle, ile trzeba, wraca na nią i nie wchodzi pod ogródki, latarnie, słupki ani w ściany. Skręt koła i obrót nadwozia mają wyglądać jak jazda (bez skoku kierunku, promień skrętu taki, jaki ma prawdziwe auto dostawcze). Obrys bierz z prawdziwych wymiarów pojazdu, z odstępem co najmniej 0,25 m. Linia liczona deterministycznie przy imporcie albo raz przy starcie, nie co klatkę.
2. **Bryły zostają na miejscu.** Mebli i pomników nie przesuwasz. Jeśli gdzieś nie ma przejazdu o potrzebnej szerokości, auto staje przed przewężeniem i zawraca albo dostawa kończy się wcześniej; opisz to miejsce w raporcie. Wjazd dostawy na daną ulicę ma sens w prawdziwym Lublinie; wątpliwości opisz dla kuratora.
3. **Piesi i Seki.** Sprawdź, co auto robi dziś, gdy na linii stoi Seki albo przechodzień, i nie pogorsz tego. Stragany, ogródki i zdarzenia, które pojawiają się o tej porze dnia, też liczą się jako bryły.
4. **Alchemia P-1** (2 wpisy to czoła kabin, przy których pas się zaczyna i kończy): zostaw z powodem w teście.
5. **Test:** lista `LEFT` ma zostać tylko z Alchemią i miejscami, w których przejazdu naprawdę nie ma. Do tego test przejazdu: dostawa jedzie całą linią, a obrys auta (z obrotem) nigdy nie dotyka bryły.

Złote ślady ruchu mogą się zmienić tylko przez dostawy. Wartości nie wpisujesz, podaj w raporcie, które i dlaczego; wpisze je orkiestrator po kontroli.

## Dowód
`pnpm dowod` z testem przejazdu. Zdjęcia: dostawa na Krakowskim i na Archidiakońskiej o godzinie dostaw, z góry i z ulicy, przed i po; film niepotrzebny, wystarczą cztery klatki co 1 s.

## Kolizje
`podesty` zmienia grunt pod schodami i może dotknąć `lublin-*`; `luki` (PR #2215) dopisał testy w packages/sim/test; `obsada` pracuje w engine. Rejestru glitchy nie edytujesz.
