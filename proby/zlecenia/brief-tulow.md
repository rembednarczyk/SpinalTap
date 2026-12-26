# Tułów i ręce z klipów w chodzie i biegu (G-2110, prośba użytkownika 26.12)
Zasady: S/brief-rules.md (S=/tmp/claude-0/s/999399459739/scratchpad). START PO SCALENIU paczki rąk (fix/rece-w-ciele). Klipy: /root/mixamo/{Female Locomotion Pack,Action Adventure Pack}; brakujące (ranni, kucanie, pistolet, pijani) pobiera orkiestrator z Dysku. FBX nie trafiają do repo.
## Stan (zmierzony)
ADR-0090 pkt 4 (17.11) zostawił górę ciała proceduralną. Do dziś zdrowa postać w chodzie i biegu ma tylko nogi z klipu. `poseBody`: obrót tułowia 0, pochylenie `RUN_LEAN` dopiero od 5 m/s (pełne 6,6), a ręce biegną od tej samej prędkości; nogi biegną już od 2 do 4 m/s. Tułów rigu to jedna bryła z biodrami, `HumanoidRetarget` nie rusza kości kręgosłupa i klatki.
Klipy (S/tulow-klipy.mjs), stopnie: chód K pochylenie -5..-3, barki wobec bioder -22..9, łokieć 25..66; bieg K 11..13, -14..29, 76..105; chód M -5..-3, -14..11, 25..58; bieg M 5..14, -26..27, 78..121.
## Zakres
1. Klipy ciała dla walk, run, walkM, runM (oraz bok i tył) w tools/animations; biodra osobno od klatki: skręt barków wobec bioder nie może obracać nóg ani całej postaci.
2. Skręt i ugięcie rozłożone na kręgosłup i klatkę w retargecie, głowa dalej patrzy przed siebie. Pożyczone ubrania, fartuch, sprężyny, kamizelka i kotwica klatki idą za kością.
3. Wolne ręce w chodzie i biegu z tych samych klipów, z odstępem od ciała jak po paczce rąk. Ta sama prędkość przejścia co nogi.
4. Celowanie, broń, niesienie, osłona, drabina, auto, ranni, kucanie: bez zmian, chyba że pomiar pokaże poprawę; celność z G-1610, G-1594, G-1608 zostaje.
5. Sprint: klip do 4 m/s, dalej pochylenie rośnie; bez skoku przy przejściach (tułów i nadgarstek na klatkę).
## Odbiór
Najpierw FILM dziś | po (Seki, Mei, Tetsu; chód 1,4, bieg 3,5, sprint 5,5, ruszanie i zatrzymanie; przód, bok, tył) dla użytkownika, testy i mutacje raz po jego zgodzie. Koszt pozowania na postać dla 46 osób. Dopisek do ADR-0090 (nowy ADR albo 0132/0142 według architekta), bo zmienia jego punkt 4.
