f=F("docs/adr/0076*.md")
f.r("Status: Zaakceptowany (7.11, decyzje użytkownika w sekcji „Decyzje użytkownika”).","Status: Wdrożony; resztka w ADR-0132. Etapy 0–4 i lżejsze tekstury do wyboru w ustawieniach są w main. Limit pamięci w MiB (dawne 5a) to ADR-0132 E13, tłum (dawny etap 6) to T1–T7 tamże, komplet 512 px (dawne 5b) jest odłożony jako zapas. ADR zostaje w spisie, dopóki użytkownik nie potwierdzi lżejszych tekstur na telefonie. Zaakceptowany 7.11 (sekcja „Decyzje użytkownika”).")
f.r(" Etapy 0–4 w main (kontrakt, warianty, Kurosawa, wiek, wczytywanie w tle, zwalnianie plików). Zostały lżejsze tekstury i modele w tłumie, plan w sekcji „Dane do budowy (22.12)”. Nowe postacie robi ADR-0132."," Nowe postacie robi ADR-0132.")
f.r("## Decyzje użytkownika (7.11)\nNadrzędny cel: **maksymalna różnorodność** postaci przy jednym, spójnym stylu.\n1. ","## Decyzje użytkownika (7.11)\nNadrzędny cel: **maksymalna różnorodność** postaci przy jednym, spójnym stylu.\n**Zmiana (22.12):** nowy styl całej obsady z generatora ADR-0132 zastępuje „spójny styl VRoid” z pkt 1.\n1. ")
f.r("5. **Rozmiar: zgoda** na obsadę do 80 MiB i wczytywanie postaci w tle.","5. **Rozmiar: zgoda** na obsadę do 80 MiB i wczytywanie postaci w tle. Od 23.12 limit 80 MiB na razie nie wstrzymuje prac, rozmiar dalej się mierzy (`docs/decyzje.md`).")
f.r("Etap 6 czeka na projekt wydajności tłumu z ADR-0132 E9.","Dawny etap 6 przejęły T1–T7 z ADR-0132.")
f.r("; po etapie 5 telefon zmieści w tym samym budżecie 3 pliki nazwane 1024 px i 8 plików tła 512 px","; limit w MiB robi ADR-0132 E13")
f.cut("### Stan na main\n","Wynik próby (23.12,","""### Stan na main
- 35 postaci nazwanych i 6 pul tła w `app/public/models/manifest.json`, 8 plików VRM, razem 46,1 MB, i osobny komplet KTX2 w `models/ktx2`.
- Gotowe: tożsamość w widoku, warianty, wiek i sylwetka, plik Kurosawy, wczytywanie w tle, zwalnianie pliku po 30 s (`MODEL_LINGER_S` w `model-memory.ts`).
- Limit jest w plikach, choć chodzi o pamięć: `QualityTier.modelFiles` to 5 w profilu `low` i 11 w `medium` oraz `high`. Dawcy ubrań nigdy nie wypadają, więc `low` przekracza limit zawsze (G-585), a plik Kurosawy pobiera się przy każdym powrocie (G-590). Naprawia to ADR-0132 E13.

**Zapas (dawne 5b, odłożone zdaną próbą KTX2):** drugi komplet plików z teksturami 512 px zajmowałby 90,0 MiB zamiast 299,0 i ważyłby 25,4 MB (pomiar 22.12, siedem plików, z mipmapami). Wraca tylko, gdy lżejsze tekstury nie wystarczą na telefonie; twarze (`Face`) zostałyby w 1024 px.

### Próba kompresji i lżejsze tekstury
**Próba (użytkownik, 23.12: „dobry plan”).** Te same pliki z teksturami KTX2 (BC7 na komputerze, ASTC albo ETC2 na telefonie), bez zmniejszania. Przyjęcie: pamięć obsady najwyżej 100 MiB, twarze i kontury bez widocznych bloków na zbliżeniu rozmowy, czas wczytania nie dłuższy niż dziś, brak wsparcia w przeglądarce daje dzisiejsze pliki.

""")
f.r("Do włączenia dla wszystkich brakuje oceny twarzy i włosów na telefonie.","Domyślnie włączone dopiero po dobrym wyniku na telefonie (`docs/decyzje.md`, 23.12); brakuje oceny twarzy i włosów przez użytkownika.")
f.cut("**Dlaczego cały komplet.**","## Konsekwencje\n","""### Czego nie wiadomo
- Jak lżejsze tekstury twarzy i włosów wyglądają na telefonie w rozmowie z bliska: ocena użytkownika.
- Pochylenie starszych (Sabu, Goro, Genzō) dalej słabo widać (G-515). To poprawka liczb w manifeście.

""")
f.r("po etapie 5 (tło 512 px) trzeba go przeliczyć na MiB","przelicza go na MiB ADR-0132 E13")
f.r("pula tła z nowych plików (etap 4) i limit w MiB po etapie 5;","limit w MiB (ADR-0132 E13);")
f.w()
# 0125 -> archive
f=F("docs/adr/0125*.md")
f.cut("Status: Przyjęty (16.12)"," Dotyczy ADR-0019","Status: Wdrożony (24.12), przyjęty 16.12. Etapy: 1 #1768, 2 #1778, 3a #1781 i #1788, 3b i 3c #1799, 4a #1964, 4b1 #1974, 4b2a #2028, 4b2b1 i 4b2c #2053, 4b2b2 #2066. Poza ADR-em zostają G-1366 pkt 2 (powalony po wczytaniu stoi, czeka na podbicie wersji zapisu z ADR-0135 etap 2) i G-2116 (cios trafia, choć pięść kończy przed celem).")
f.r(" Plan reszty: „Dane do budowy (22.12)”.","")
f.r("Reguły w „Etap 4a i 4b1”, reszta w „Dane do budowy (22.12)”.","Reguły w „Etap 4a i 4b1” i dalszych sekcjach.")
f.r("Pkt 2 (wczytanie) czeka na podbicie wersji zapisu.","Pkt 2 (wczytanie) czeka na podbicie wersji zapisu (ADR-0135 etap 2).")
f.cut("### Stan na main\n- Etap 4b2a","### Wartości\n","")
f.cut("### Test przyjęcia\n","### Przypadki brzegowe\n","")
f.cut("- Osiłek zajmuje miejsce zwykłego członka grupy. Na Rynku","### Czego nie wiadomo\n","\n")
f.w()
