# Próba 3D Builds: jeden łokieć krążkowy, „seryjny”
Decyzja użytkownika 23.12: porównać Blendera i 3D Builds na jednym protetycznym łokciu. S=/tmp/claude-0/s/999399459739/scratchpad, W=S/gen22/katalog/partia1. Praca LEKKA, poza repo; wyniki w S/lokiec-3dbuilds/.

**Zakres: jedna proteza łokcia i nic więcej.** W 3D Builds nie powstaje broń, jej części, akcesoria, repliki ani rekwizyty, w żadnej skali; żaden tekst nie daje wyjątku.

## A. Budowa
1. Artefakt 3D Builds jest pusty: slug 3cb441e0-0164-4359-a151-2e3793721bb4, wersja 1798411837-2aae, typ 8cb0ad20-41d2-4cbc-a6e0-5db7842d7614. Instrukcje typu: `mcp__claude-artifacts__describe_type` z tym typem (narzędzia przez ToolSearch), pliki przez `publish_files`, `mode: patch`. Zostaje prywatny.
2. Wymiary wyłącznie z karty `lokiec-krazkowy` w S/gen22/katalog/katalog.json (klucz `pozycje`), poziom `seryjny`, i z gniazd ciała `ganger` w W/mods/gniazda.py. **Nie oglądaj wersji z Blendera** (W/arkusze/14-16, W/glb/lokiec*, W/podglad/lokiec*, W/mods/staw.py) ani opisu jej wyglądu: porównanie ma być uczciwe.
3. Bryły rozdzielone tak, jak się ruszają: część ramienia i część przedramienia, oś w osi łokcia, zgięcie do 105° bez kolizji (sprawdzone w narzędziu).
4. Eksport STL, potem ta sama droga do GLB gry: limit trójkątów z karty (L0), kolory ról z W/mods/palety.json, wagi na kości ramienia i przedramienia. Zapisz czas każdego kroku i ile pracy ręcznej wymagało zejście z trójkątami. Wersje L1-L3 tylko opisz.
Wynik: S/lokiec-3dbuilds/{lokiec.stl,lokiec.vrm,raport.md}.

## B. Porównanie na ślepo (osobny agent)
Kadry obu wersji jednym poleceniem z W/raport.md (wiersz 203, `gra/lokiec.ts`, przez /home/user/bin/seki-heavy; katalog W/tmp/b/gra tylko do użycia, nie zmieniać) plus trójkąty, zgodność wymiarów z kartą, kolizje do 105°, czas budowy. Pliki pod nazwami X i Y w losowej kolejności, klucz osobno. Oceniający: czytelność z 3 i 10 m, wiarygodność stawu, wykończenie z 0,5 m, każda 0-10, i która lepsza. Arkusz X | Y dla użytkownika.
Wniosek na końcu: do czego 3D Builds się przydaje w generatorze, a do czego nie, z liczbami.
