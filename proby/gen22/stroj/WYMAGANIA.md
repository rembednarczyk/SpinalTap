# Strój Seki: wymagania i trzy wersje (22.12)
Skróty: ink = `packages/narrative/ink/pl`, core = `packages/core/src`, rnd = `packages/engine/src/renderer`. [P] = propozycja.

## Fakty
- Kobieta po wypadku, bez imienia (`docs/seki-senshi-plan.md`:4). Dawniej kurierka, Aya (ink/m3-echo:20, 48). Teraz zlecenia i dług u Kaito (ink/m0:68, 74).
- Start: 120 eddies (core/state/domain-state:82), pierwsza wypłata 500 minus 300 za pistolet (core/quest/definitions:26, 59). Nowych ubrań nie kupi.
- Mówi krótko, sucho: „Niech będzie. Na razie.” (ink/m0:63).
- Inni: „kobieta z wraku” (ink/m0:110), „Porządna dziewczyna” (ink/metro:148), „ktoś w twojej kurtce” (ink/enc-targ:6). Mundurka tekst nie zna.
- Przedmiot startowy: „Skórzana kurtka z wypalonym logo kuriera” (`packages/ui/src/i18n/pl/domain.ts`:36) i spodnie cargo (:38). Model pokazuje mundurek.
- Dwa porty na karku (ink/m3-echo:100). Kurtki łata Oyaji (ink/m4-oyaji:20).

## Kolory zajęte
Hebi `#4fa85c`, Tessen `#2f4a6b` (rnd/faction-colors:9), mundur `#22324a`; ludzie Kagami: kamizelka `#6b7352`, spodnie `#56627a` (rnd/loadout:100); Kaito `#8d4a26`, Mori `#c9c2b0`. Rdzawy `#b5652b` ma dostać personel portu (ADR-0086), więc pomarańcz `#f0641e` tylko w detalach.

## Kamera i ekwipunek
- **Z oczu:** tylko przedramiona i dłonie, z `seki.vrm`, skala 1,15 (rnd/fpp-hands:94). Dziś goła skóra. Ubrań z ekwipunku tu nie widać, rękaw bazowy będzie widoczny zawsze.
- **Zza pleców:** 2,2 m (`camera-rig.ts`:16). Długa broń wisi skosem między łopatkami, kabury na obu biodrach: znak musi wystawać poza broń, biodra bez kieszeni.
- **Kurtka Hebi** to osobna siatka: chowa zakrytą górę, dodatki i skórę rąk. **Kamizelki** barwią całą górę i dokładają płytę, także na plecach. **Spodnie** tylko barwią. **Hełm** dziś nie chowa włosów.
- „Kurtka Seki” i spodnie cargo nic nie zmieniają: zdjęcie ich nie zmieni wyglądu.

## Wymiary (m, model bez skali 1,04)
- Zmierzone: biodra 0,91, kość szyi 1,315, porty 1,373–1,401, włosy z tyłu kończą się na 1,404, dzisiejszy kołnierz na 1,369.
- Kołnierz z tyłu do 1,355 [P], wtedy porty widać między nim a włosami. Kurtka Hebi sięga ok. 1,35 (szacunek z jej pliku, bez próby na Seki). Dół góry najniżej 0,76 (decyzja 20.11).
- [P] Góra i rękawy do 1,5 cm od ciała, inaczej rozepchną kurtkę Hebi. Nadgarstek do 3,5 cm promienia, żeby było widać pierścienie wszczepu.
- Materiały `Tops`, `Bottoms`, `Accessory` zostają. Znak na `Accessory`, bo `Tops` jest barwione.

## Wersje (całość [P])
Wspólne: zakryty tors, długie spodnie, płaskie buty, spinka, gołe dłonie.

### A. Ostatni kurs (ślad mundurka)
- **Sylwetka:** prosta, kurtka do bioder.
- **Warstwy:** skórzana kurtka `#23235a`, zapięta koszula `#e9e6df`, proste spodnie z płótna `#45434a`, buty `#2a2420`. Kokarda staje się pomarańczową lamówką.
- **Z oczu:** granatowy rękaw, biały mankiet.
- **Tył:** pomarańczowy pas przez oba barki, pod nim wypalone logo kuriera.
- **Zużycie:** otarcie od pasa bezpieczeństwa, lewy rękaw pocięty szkłem i zszyty.
- **Powód:** kurtka z nocy wypadku, zgodna z opisem przedmiotu.

### B. Pasy z wraku
- **Sylwetka:** wąska góra, szerokie spodnie z wysokim stanem.
- **Warstwy:** dzianina `#a3938f`, spodnie robocze `#4a3630`, szelki z pasów auta `#15161a`, ciężkie buty.
- **Z oczu:** rękaw podwinięty do połowy, na lewym nadgarstku rzemień po kajdankach.
- **Tył:** szelki w Y, na lędźwiach pomarańczowa klamra pasa.
- **Zużycie:** strzępione pasy, łaty na kolanach.
- **Powód:** „walczyłaś z pasami jak z wrogiem” (ink/m0:59). Wymaga zmiany opisu kurtki.

### C. Kurs dachami
- **Sylwetka:** szerokie barki, kurtka do pasa, wąskie nogawki w wysokich butach.
- **Warstwy:** kurtka przeciwdeszczowa z powlekanej skóry `#b08d3c`, długi czarny podkoszulek i spodnie `#23202a`, nakolanniki.
- **Z oczu:** żółty rękaw, czarny ściągacz.
- **Tył:** kołnierz wycięty w V pod porty, od niego czarny panel z pomarańczowym zamkiem do pasa.
- **Zużycie:** przetarte łokcie, pęknięta powłoka na barkach.
- **Powód:** wspomnienie dachu w deszczu (ink/m3-lustro:245); kołnierz wyciął Mori.

## Rekomendacja
A: zgadza się z tekstem gry i zachowuje dzisiejsze kolory. Ryzyko: granat zbliża ją do Tessen, więc biel i pomarańcz muszą być widoczne z tyłu. Policzona odległość barw (CIE76): granat A od Tessen 25, od munduru 24, żółty C od najbliższej 25, dzianina B od Moriego 18. Sylwetki ocenione tylko z opisu, obrazów jeszcze nie ma.
