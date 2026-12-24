Zbuduj scenę pierwszego wybudzenia (decyzje użytkownika 16–17.12).

Po kolei w scenie:
1. Start nowej gry w FPP. Obraz jest rozmazany i stopniowo się wyostrza (efekt przywracanego obrazu, ok. 3–4 s), a Seki leży na NISKIM MATERACU (futon lub materac na podłodze, ok. 15–20 cm; decyzja użytkownika zamiast łóżka).
2. Seki wstaje klipem Mixamo „Stand Up”: plik /root/mixamo/wybudzenie/Stand Up.fbx, 30 kl./s, 249 klatek.
   - Przytnij do ok. 6,5 s, bo po 7 s postać kładzie się z powrotem.
   - Klip zaczyna od leżenia na plecach (biodra ok. 11,5 cm). Seki wstaje na tej samej płaszczyźnie, na której leży; biodra przesuwają się ok. 86 cm w stronę stóp.
   - Ustaw materac tak, żeby stopy na końcu klipu stały na podłodze, a nie na materacu. Przy wysokości 15–20 cm sprawdź, czy wystarczy położyć postać tak, żeby po przesunięciu stopy wyszły poza materac. Jeśli nie, dodaj niewielkie obniżenie korzenia w fazie siadania (ok. 2–4 s).
   - Pomiary klipów: scratchpad/wybudzenie/a.mjs i b.mjs.
   - Klip dodajesz tym samym torem co pozostałe klipy Mixamo: tools/animations i docs/animacje-mixamo.md.
3. Dopiero po wstaniu odzywa się Mori i zaczyna pierwszą rozmowę: węzeł ink `wake_up` w packages/narrative/ink/{pl,en}/m3-echo.ink. Mori zaczyna sam, bez interakcji gracza.

Granice:
- Materac to obiekt lokacji (zasady w docs/zasady-lokacji.md). Pozę leżenia ma już packages/engine/src/renderer/clips/pose-lay.ts („Laying”).
- Tekst dla gracza tylko w i18n/{en,pl}.
- Rozmazanie to efekt renderera; jeśli zmienia wygląd NPR, potrzebna nowa migawka e2e/npr-perf.spec.ts, obejrzana przed commitem.
- Jeśli zmieni się złoty hash, nie zapisuj go, tylko zgłoś. Zmiana zapisu wymaga migracji z testem.
- Plik w changelog.d/.

Kandydaci animacji: jeśli zobaczysz lepszy klip do tej sceny, wpisz go do sekcji „Kandydaci animacji” w raporcie, ale nie wdrażaj.

Zasady:
- tylko nowe commity, bez amend i reset; nie pushujesz;
- pnpm exec, nie npx; testy uruchamiasz z korzenia worktree;
- czytasz deklaracje, nie pliki (`pnpm kod <plik> [nazwa]`, `pnpm adr <nr> [sekcja]`);
- bez `git add -A`, gdy bramka chodzi w tle;
- jedno czekanie trwa najwyżej 270 s; przebieg ma ok. 100 tur;
- nie kończ, dopóki każda bramka (pnpm gates) nie da wyniku; nie kończ tury z „czekam na wynik”.

Raport do 2500 znaków: commity, bramki, hash, czego nie sprawdzono.
