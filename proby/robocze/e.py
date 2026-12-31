import glob,re
R="/home/user/SpinalTap/.claude/worktrees/adr/docs/"
def ed(pat,subs):
    p=glob.glob(R+pat)[0]; t=open(p,encoding="utf-8").read(); n0=len(t.encode())
    for a,b in subs:
        c=t.count(a)
        if c!=1: print("!!",pat,c,a[:90]); continue
        t=t.replace(a,b)
    open(p,"w",encoding="utf-8").write(t); n=len(t.encode()); print(pat,n0,n,f"{100*(n-n0)/n0:+.1f}%")
def line(pat,start,new):
    """replace the one line starting with start (None deletes)"""
    p=glob.glob(R+pat)[0]; L=open(p,encoding="utf-8").read().split("\n")
    i=[k for k,x in enumerate(L) if x.startswith(start)]
    if len(i)!=1: print("!!line",pat,len(i),start[:80]); return
    L[i[0]:i[0]+1]=[] if new is None else new.split("\n")
    open(p,"w",encoding="utf-8").write("\n".join(L))

# ---- 0143
A="adr/0143*.md"
line(A,"| P2 | włączenie P1","| P2 | **włączenie dla gracza**, nowe migawki NPR razem z kadrem kałuży na mokrej ulicy (G-1128). Do użytkownika przed włączeniem: dwa kadry, klinika i deptak (25.12), decyzja o farbie: w całości, słabsza albo wcale (26.12), oraz o świetle neonów na postaciach. Parametr `look` zostaje, bo elewacje, farba i postacie mają osobne przełączniki | M | ocena wzorcowego fragmentu co najmniej 8/10 w każdej cesze; 33 ms na telefonie i etap „co ujmujemy” (ADR-0079); dla elewacji także G-2282 (#2222) |")
line(A,"| P3 | **elewacje 2077**","| P3a-1, P3a-2 (zrobione 22. i 24.12, #2031, #2062) | **elewacje 2077** na 14 budynkach przy klinice: ściana, parter, dach i budynki fabuły. Szkice rodzin przyjęte przez użytkownika 22.12 | L | P1 |")
line(A,"| P3a-3 | **ściany centrum**","| P3a-3 (zrobione 31.12, #2169, #2194, #2204, #2219) | **ściany**, za `?look=elewacje` (też `?look=full,elewacje`): centrum (a), mniej zadbane dzielnice (w), nadbudowy (b), portal kliniki, kartusz i detal frontów (c); stany niżej | L | P3a-2 |\n| P3a-4 | **koronka na dachu kliniki**: sterczyny, arkady i prawdziwy prześwit, odłożone z porcji c (użytkownik, 30.12: „sterczyny i arkady koronki później”) | do wyceny | P3a-3 |")
line(A,"| P3g | **drzewa","""| P3b | **reszta wschodniego Krakowskiego i nadbudowy w reszcie miasta** (narzędzie przydziału rodzin, wersja średnia na ok. 500 domach); część gotowa: nadbudowy dziewięciu domów (#2072), głębia ich okien i kurtyny (#2094), lampiony (#2103) | M | ocena wzorcowego fragmentu |
| P3c-brama | **Brama Krakowska**, próba warstwy 2077: bryła i oś przejazdu (G-2084), dziedziniec, ganki z broną, pająk 2077, rysa i mur ze światła, chodzony ganek; [plan](../plany/brama-krakowska-dziedziniec.md) | L | ocena wzorcowego fragmentu |
| P3c | **Stare Miasto**: Sieć, Ganek, skromny Wielki porządek i Fala, SAKE i DENKI, warstwa 2077 na zabytkach | M | P3b, P3c-brama |
| P3d | **targ i Podzamcze**: kamienice, Dom, Hala, Płyta | M | P3b |
| P3-grunt | **lżejsza siatka gruntu** o co najmniej 100 tys. wierzchołków, bez zmiany obrazu; uproszczenie, które przesuwa krawężnik, robi ADR-0104 E6d | M | nic |
| P3e | **zachodnie Krakowskie, Plac Litewski, Niecała, Chopina** | M | P3b |
| P3f | **Czechówka, Podwale, doki** | S | P3d |
| P3g | **drzewa"""+open(glob.glob(R+A)[0],encoding="utf-8").read().split("| P3g | **drzewa",1)[1].split("\n",1)[0])
line(A,"  - **Zapas miasta** (limit","  - **Zapas miasta:** limit to 3 mln wierzchołków (użytkownik, 30.12, G-2280), a test liczy też miasto z elewacjami. Ta porcja dokłada 3926 wierzchołków z kamerą przy klinice.")
line(A,"- Przed P3e potrzebne jest odchudzenie","- Odchudzenie siatki gruntu (P3-grunt) nie blokuje już kolejnych etapów: limit miasta to 3 mln (użytkownik 30.12, ADR-0079), a z najcięższego miejsca z elewacjami zostaje 310 646 wierzchołków. Zostaje w planie, bo pilnuje klatki i pamięci telefonu.")
ed(A,[
("Każdy etap wchodzi do gry po niezależnej ocenie obrazu i kodu, bez osobnego pytania; użytkownik dostaje zrzuty przed i po.","Każdy etap wchodzi do main za przełącznikiem `?look=` po niezależnej ocenie obrazu i kodu, bez osobnego pytania; użytkownik dostaje zrzuty przed i po. **Domyślnie włącza go dopiero P2, pod dwoma warunkami użytkownika:** wzorcowy fragment od kliniki do Neon Koi ma co najmniej 8/10 w każdej cesze (24.12, przed nim nie rusza też reszta miasta), a telefon schodzi do 33 ms na klatkę (29.12; Rynek z `?look=full` miał 46,4 ms, ADR-0079, siódmy pomiar). Najpierw budujemy całość, potem ujmujemy po pomiarze części (24.12)."),
("Nocą 55 do 65% obrazu to cień (jasność poniżej 0,12), 8 do 12% to neon i lampy.","Nocą 55 do 65% obrazu to cień (jasność poniżej 0,12), a na każdej ulicy widać wyspy światła (24.12, zamiast progu 8 do 12% neonu i lamp)."),
("→ ocena fragmentu → włączenie dla gracza (P2) → Brama Krakowska → reszta miasta.","→ ocena fragmentu → włączenie dla gracza (P2) → Brama Krakowska → reszta miasta. Stan 31.12: wszystko przed oceną jest w main, następna jest ocena fragmentu."),
("P3a-1 ściana i parter (zrobione 22.12, #2031, za `?look=elewacje`), P3a-2 dach i budynki fabuły, P3a-3 malunek i ślady zużycia (po P1). Dalej: P3b reszta Krakowskiego i nadbudowy, P3c Stare Miasto, P3d targ i Podzamcze, P3e zachód Krakowskiego i Plac Litewski, P3f Czechówka, Podwale, doki.","P3a-1 ściana i parter, P3a-2 dach i budynki fabuły, P3a-3 malunek i ślady zużycia, wszystkie w main za `?look=elewacje`. Dalsze etapy są w tabeli."),
("kartusz wchodzi w tej porcji, a limit siatki 14 frontów rośnie po pomiarze (użytkownik 29.12, `decyzje.md`).","kartusz i wyższy limit siatki 14 frontów (użytkownik 29.12) weszły w porcji c (G-2222, #2219)."),
("**Dla P2:** sprawdzić na telefonie i na niskiej jakości, i powtórzyć kadry z nadbudowami po P3b.","**Dla P2:** zmierzyć koszt części na telefonie (`?koszt=moc`, ADR-0079), sprawdzić niską jakość i powtórzyć kadry z nadbudowami po P3b."),
("  - Pomiary i testy są w opisie PR. Telefon nie był mierzony.\n","  - Pomiary i testy są w opisie PR. Na telefonie zmierzono tylko cały wygląd bez elewacji (29.12, ADR-0079, siódmy pomiar); podział na części da `?koszt=moc`.\n"),
("odbity promień trafia we własny bruk i odbicie słabnie.\n  - Pomiary i testy są w opisie PR. Telefon i prawdziwa karta graficzna nie były mierzone.","odbity promień trafia we własny bruk i odbicie słabnie.\n  - Pomiary i testy są w opisie PR. Na telefonie jak w P1d-2b: tylko cały wygląd, bez podziału na części."),
("Prawdziwy prześwit, sterczyny i arkady są odłożone.","Prawdziwy prześwit, sterczyny i arkady są odłożone do P3a-4."),
("`docs/plany/brama-krakowska.md`; czeka na wybór koloru snopów.","`docs/plany/brama-krakowska.md`; snopy mają kolor #f29a80 (użytkownik, 24.12: „Belki koralowe”)."),
("  - Bez zmian: obrys, bryła, wysokości, hełm, blanki, wnęka z obrazem, tablica muzeum, wolny przejazd.","  - **Kolejność (użytkownik, 24.12):** bryła i oś przejazdu (brama w grze jest o 27% za niska, a przejazd do 2 m obok osi, G-2084), dziedziniec, ganki z broną, pająk 2077, rysa i mur ze światła, chodzony ganek. Snopy zostają na y 29,5.\n  - Rysa i mur nie zmieniają poprawionej bryły, hełmu, blanek, wnęki z obrazem, tablicy muzeum ani wolnego przejazdu."),
("Koszt pokoi za oknami na prawdziwej karcie i telefonie: nie zmierzony.","Koszt pokoi za oknami na telefonie: osobno nie zmierzony, da go `?koszt=moc` (ADR-0079)."),
("(szacunek +12 tys. wierzchołków przy zapasie 32 830)","(szacunek +12 tys. wierzchołków przy limicie miasta 3 mln)"),
])
# ---- 0142
A="adr/0142*.md"
line(A,"| C0 |","| C0 | miejsce w `toon-shader.ts` na kod z C1, obraz bez zmian: plik ma 500 linii, czyli cały limit; część gotowa: miasto, mrok, otoczenie, pokoje, lampy i mokry grunt są w osobnych plikach `npr/toon-*.ts` | S | nic, można robić już teraz | `npr/toon-shader*.ts` |")
line(A,"| C2 |","| C2 | strojenie z tabeli wyżej, tłum, barwione ubrania, rekwizyty; neony na postaciach przez istniejące `npr/figure-neon.ts` (ADR-0143 P1d-2c, #2156, `?look=neony,postacie`), bez drugiego mechanizmu, mierzone razem z `?look=full` | M | C1 | jak C1, `outline.ts`, `figure-neon.ts` |")
line(A,"| C3 |","| C3 | film i ujęcia dla użytkownika, pomiary, niezależna ocena | S | C2 | skrypt w `tools`, bez zmian w grze |")
line(A,"| C4 |","| C4 | włączenie dla gracza, nowe migawki NPR; stary wygląd zostaje pod przełącznikiem | M | ocena z C3 co najmniej 7/10 w każdym punkcie | `toon-shader*.ts`, `presets.ts`, `e2e/__snapshots__` |")
ed(A,[
("**Włączenie dla gracza wymaga osobnej zgody po filmie (etap C4).**","**Włączenie dla gracza (C4):** bez czekania na osobną zgodę, gdy niezależna ocena da co najmniej 7/10 w każdym punkcie (użytkownik, 23.12: „Włącz po dobrej ocenie”, `docs/decyzje.md`). Film powstaje i trafia do użytkownika, a stary wygląd zostaje pod przełącznikiem."),
("\n**Włączenie (C4), decyzja użytkownika 23.12:** bez czekania na osobną zgodę, gdy niezależna ocena da co najmniej 7/10 w każdym punkcie. Film powstaje i trafia do użytkownika, stary wygląd zostaje pod przełącznikiem.\n",""),
("a decyzja o włączeniu jest osobna. Flaga znika w C4 albo razem z kodem, jeśli użytkownik odmówi.","a włączenie jest osobnym krokiem. Różnica: flaga zostaje po C4, bo stary wygląd ma być dostępny (użytkownik, 23.12)."),
("## Test przyjęcia\n","**Nowa Seki (ADR-0132 E8s):** czy wchodzi do gry od razu po zgodzie na arkusz, czy razem z tym cieniowaniem, czeka na odpowiedź użytkownika (31.12); zalecenie: od razu. C0 i C1 nie czekają na tę odpowiedź.\n\n## Test przyjęcia\n"),
("- **C3:** użytkownik ogląda film. Czas klatki","- **C3:** film trafia do użytkownika, a ocenia osoba, która nie budowała zmiany. Czas klatki"),
("migawki obejrzane przed commitem, stara ścieżka usunięta, `reference-m0` w progu.","migawki obejrzane przed commitem, stary wygląd działa pod przełącznikiem, `reference-m0` w progu."),
("Dwie ścieżki shadera naraz to więcej kompilacji; dlatego C4 usuwa starą.","Dwie ścieżki shadera to więcej kodu i kompilacji, a obie zostają po C4. Czas startu zmierzyć w C3."),
])
# ---- 0062
A="adr/0062*.md"
line(A,"  - Strona od nowego miasta jest neonowa.","  - Strona od nowego miasta jest neonowa. Na Bramie Krakowskiej dawne neony gzymsów, zegar-hologram, LED na hełmie i ekran zastąpi „złota rysa z murem światła” (użytkownik, 23.12). Do budowy P3c-brama z [ADR-0143](0143-pelna-moc-kierunek-obrazu-miasta.md) stoją w grze; projekt: `docs/plany/brama-krakowska.md`.")
line(A,"| T1 |","| T1 | Trybunał: przepis z trzema kondygnacjami, portyk albo ryzalit z osią, zegar, beżowy tynk, zielony dach, neon Trasy bez zmian; przed budową szkic własnego pomysłu 2077 z powodem w świecie gry | M | zdjęcia czterech ścian | nowy `landmarks/trybunal.ts`, `recipes.ts` |")
line(A,"| N1 |","| N1 | Rejestr zabytków NID; część gotowa: 143 domy z rejestru nie mają śladów zużycia (G-2253, #2212). Zostaje graffiti na nich (czeka na odpowiedź użytkownika (31.12), zalecenie: zdjąć, a nadbudowy 2077 zostawić) i 11 domów wątpliwych | S | odpowiedź użytkownika | `tools/osm-import/src/{register,props-decals}.ts`, `data/nid/register.json` |")
ed(A,[
("Wieży Trynitarskiej i Zamku. Kaplica","Wieży Trynitarskiej i Zamku. Bryła Bramy Krakowskiej jest do poprawy: 29,5 m zamiast 40,3 m i przejazd obok osi łuku (G-2084). Kaplica"),
("Przepis dodaje detal, nie zmienia bryły.","Przepis dodaje detal, nie zmienia bryły. Od 22.12 wolno też „trochę wariacji przy zabytkach” (użytkownik): każdy ważny zabytek dostaje własny pomysł z powodem w świecie gry, a miejsce, obrys i główna bryła zostają (zasady: ADR-0143, „Warstwa 2077 na zabytkach”)."),
("Wyjątkiem jest D1, bo otwarcie wirydarza zmienia kolizję miasta; przed budową sprawdzić, czy złoty hash to widzi, i jeśli tak, zapytać użytkownika.","Wyjątkiem jest D1, bo otwarcie wirydarza zmienia kolizję miasta. Złoty hash wolno wtedy zmienić bez pytania: ręcznie, po przyjęciu przez niezależnego weryfikatora, z przyczyną w commicie (użytkownik, 23.12). Z dziedzińców G-079 pierwszy jest dziedziniec Bramy Krakowskiej."),
("### Czego nie wiadomo\n","### Czego nie wiadomo\n- Do sprawdzenia przy budowie O2 i O3: kolejność wobec ADR-0143 P3c, które też zmienia zabytki Starego Miasta.\n"),
])
# ---- 0068
A="adr/0068*.md"
line(A,"| Z4a |","| Z4a | Balustrady biegów i podestów schodów głównych (x 785..801, z 236..250) | S | scalenie #2218 (podesty i stopnie tych samych schodów, G-849) | `mapcity` (schody), bez zmiany kolizji biegu |")
line(A,"| Z6 |","| Z6 | Warstwa 2077: najpierw szkic jednego własnego pomysłu na zamek (zasady ADR-0143), potem budowa; pomiar gęstości drzew i zamknięcie G-207 | M | Z3b | `landmarks/layer2077.ts`, `drones/` |")
ed(A,[
("pod ochroną dronów (decyzja użytkownika 1.11). Od placu","pod ochroną dronów (decyzja użytkownika 1.11). Od 22.12 obowiązują zasady z ADR-0143, „Warstwa 2077 na zabytkach”: jeden własny pomysł z powodem w świecie gry, a Kaplica jako miejsce kultu bez reklam i hogramów handlowych. Reszta punktu to materiał do szkicu w Z6. Od placu".replace("hogramów","hologramów")),
("więc nie powinien się zmienić. Zgody na jego zmianę nie ma.","więc nie powinien się zmienić. Gdy zmieni go przyjęte zachowanie, wolno go podnieść bez pytania: ręcznie, po przyjęciu przez weryfikatora, z przyczyną w commicie (użytkownik, 23.12)."),
])
# ---- 0084
A="adr/0084*.md"
for s in ("| 2a |","| 2b |","| 2c |","| Odbicie znanej lampy","| Pudełko ulicy","| Odświeżanie pudełka","| Sonda |","| Fresnel |","| Stopnie |","- **2a:**","- **2b:**","- **2c:**","- **Plac i park:**","- **Pasaż i wnętrze:**","- **Granica dzielnic:**","- Koszt 2b na"): line(A,s,None)
line(A,"| 3b |","| 3b | Kręgi od kropli w stojącej wodzie, tylko w deszczu | S | nic | `npr/toon-wet-ground.ts`, `npr/wet-mirror.ts` |")
line(A,"- **low (telefon):**","- **low (telefon):** bez dodatkowego przebiegu; grunt sam liczy odbicia najbliższych szyb i smugi świateł (`npr/wet-panes.ts`).")
line(A,"- **medium:**","- **medium i high:** własny marsz po głębi ekranu (`npr/wet-mirror.ts`), dopuszczony przez użytkownika 22.12.")
line(A,"- **high:**","- Tak działa mokra ulica z ADR-0143 P1c (#2138), na razie za `?look=full`. Do jej włączenia (ADR-0143 P2) gracz widzi dawną sondę w stojącej wodzie, a na `low` pasy odbić.")
line(A,"- **Część etapu 2 już działa:**",None)
line(A,"- **SSR znów dopuszczone",None)
line(A,"- **Brak:**","- **Brak:** kręgów od kropli i rozbryzgu pod stopą. Krople deszczu na ziemi są tylko na `high` (`atmosphere.ts:453`, 900 cząstek, zasięg 9 m).")
line(A,"- **Etapy 2a, 2b i 2c zastąpiło","- **Etap 2 zastąpiło P1c z ADR-0143 (27.12, #2138).** Położenia odbicia pilnuje `wet-trace.test.ts` (do 5° od kierunku lustrzanego). Kadr migawki z kałużą (G-1128) robi ADR-0143 P2.")
ed(A,[
("w main są etap 1 (#591) i wysychanie z pogodą (#1204), zostały etapy 2 i 3.","w main są etap 1 (#591) i wysychanie z pogodą (#1204), a etap 2 zastąpiła mokra ulica z ADR-0143 P1c (#2138). Zostały 3a i 3b."),
("`packages/engine/src/npr/toon-shader.ts` (blok `WATER_MASK`, od ok. l. 361)","`packages/engine/src/npr` (blok `WATER_MASK`)"),
("- **Słaby telefon:** bez sondy i kręgów; zostają strefy, pasy lamp i rozbryzg wyłączony.","- **Słaby telefon:** bez kręgów i rozbryzgu."),
])
# ---- 0087
ed("adr/0087*.md",[("jeśli się zmieni, praca staje i pytanie wraca do użytkownika, bo zgody nie ma.","gdy zmieni go przyjęte zachowanie, wolno go podnieść bez pytania: ręcznie, po przyjęciu przez weryfikatora, z przyczyną w commicie (użytkownik, 23.12).")])
# ---- 0094
ed("adr/0094*.md",[("### Czego nie wiadomo\n","### Czego nie wiadomo\n- Do sprawdzenia przy budowie ADR-0143 P3c: czy kable, lampiony i kurtyny nad Grodzką nie przecinają liny.\n")])
# ---- 0104
A="adr/0104*.md"
line(A,"| E4a |","| E4a | Raport próby do main i sztuczna dzielnica poza grafem dla testów syntetycznych, bo po przełączeniu Starego Miasta żadna prawdziwa nie zostanie; część gotowa: pomocnik `OFF_GRAPH` działa w czterech testach | S | nic | `tools/osm-import/test/off-graph.ts`, `docs/plany` |")
line(A,"| E6d |","| E6d | Uproszczenie obrysów gruntu do 10 cm, z przesunięciem krawężnika; odchudzenie bez zmiany obrazu robi wcześniej ADR-0143 P3-grunt | S | E6c, ADR-0143 P3-grunt | `ground.ts`, tablice |")
ed(A,[("jeden próg okruchów (G-665)","jeden próg okruchów (przyczyna G-665, wpis w archiwum, #440)")])
# ---- 0111
A="adr/0111*.md"
line(A,"- Czy odnowienie datku",None)
line(A,"| 3e |","| 3e | Holo-wystawa nad wirydarzem | S | G-079 (otwarty wirydarz w67884879, 615 m²) | `ck-stage/` |\n| 3f | Datek raz na występ, zapamiętany w zapisie (G-1067): klucz występu, wyższa wersja zapisu z migracją; można połączyć z 3b | S | nic | `stage-tips.ts`, `context.ts`, `packages/persistence/src/migrations.ts` |")
ed(A,[
("zostały 3b–3d i holo-wystawa.","zostały 3b–3d, holo-wystawa (3e) i datek w zapisie (3f)."),
("daje „Wrzuć kredyty” (mała kwota, mała reputacja u mieszkańców, raz na występ)","daje „Wrzuć parę złotych” (mała kwota, mała reputacja u mieszkańców, raz na występ, zapamiętane w zapisie: użytkownik, 23.12)"),
("Bez nowych zadań i bez zmian zapisu poza tym, co już zapisuje portfel i reputacja.","Bez nowych zadań. Zapis trzyma portfel, reputację i klucz występu z datkiem (3f)."),
("datek 5 kredytów i 1 reputacji, bilet 10 kredytów,","datek 5 zł i 1 reputacji, bilet 10 zł (waluta to złote, użytkownik 22.12),"),
("| plansze po H1 (reset sesji) |","| nic (potrzebna część H1, `SESSION_PARTS`, jest w main, #2021) |"),
("Gdyby datek miał przestać odnawiać się po wczytaniu (G-1067), potrzebny jest zapis klucza występu.","3f podnosi `SAVE_SCHEMA_VERSION` z migracją: starszy zapis dostaje pustą listę datków."),
("- **3d:** każda z pięciu","- **3f:** zapis i wczytanie w trakcie tego samego występu nie przywraca datku; stary zapis wczytuje się przez migrację. Dziś pada.\n- **3d:** każda z pięciu"),
])
# ---- 0114
A="adr/0114*.md"
line(A,"| N3 |","| N3 | G-1752: powrót patroli do 300,25 s po rozroście mapy. Dwa sposoby zmierzone 20.12 zawiodły: strefy zamieszkania (385,6 i 434,5 s) i komórki do Zamojskiej i Unii (377,2, 391,4 i 426,4 s). Czeka na odpowiedź użytkownika (31.12); zalecenie: skrócić rewiry, limit 5 minut zostaje | M | odpowiedź użytkownika; potrzebne dopiero przy wznowieniu rozrostu | `packages/sim/src/world/police-*`, test `police-over-tiles` |")
line(A,"- Czy strefy zamieszkania","- Jak krótkie muszą być rewiry, żeby każdy powrót zmieścił się w 300,25 s: pomiar w N3 po odpowiedzi użytkownika. Dzisiejszej mapy to nie dotyczy.")
ed(A,[("Jeśli się zmieni, praca staje i pytanie wraca do użytkownika.","Gdy zmieni go przyjęte zachowanie, wolno go podnieść bez pytania: ręcznie, po przyjęciu przez weryfikatora, z przyczyną w commicie (użytkownik, 23.12).")])
# ---- plan elewacji, backlog
ed("plany/elewacje-2077.md",[("a zapas to 32,8 tys. Zalecenie: przed nimi odchudzić siatkę gruntu (1 943 082 wierzchołki) o co najmniej 100 tys. osobnym zleceniem. Limitu nie podnosimy bez decyzji użytkownika (ADR-0079).","a limit miasta to 3 mln (użytkownik 30.12, ADR-0079) i z najcięższego miejsca z elewacjami zostaje 310 646. Odchudzenie siatki gruntu (1 943 082 wierzchołki) o co najmniej 100 tys. nie blokuje więc tych etapów, ale zostaje w planie (P3-grunt).")])
for k,f in (("Podwale","podwale"),("Niecała","niecala"),("Chopina","chopina")):
    line("backlog.md",f"| {k} | surowa w toku",f"| {k} | surowa, w main; szkic karty (`docs/lokacje/dzielnica-{f}.md`); zostają karta, scena i zlecenie (ADR-0114 D0–D4) |")
# ---- README
import io
for n,s in {
"0143":"Do wdrożenia (22.12); za przełącznikiem w main: P1, P1b–P1d, P3a-1 do P3a-3 i P4; dalej ocena fragmentu od kliniki do Neon Koi i P2, potem Brama Krakowska i reszta miasta (P3b–P3h)",
"0142":"Przyjęty (22.12); samego cieniowania jeszcze nic w kodzie, C0 i C1 można robić; włączenie po ocenie co najmniej 7/10, stary wygląd pod przełącznikiem",
"0062":"Przyjęty; zostają Trybunał, Bernardyni, skan i przepisy ogólne, reszta rejestru NID, Dominikanie",
"0084":"Przyjęty (15.11); etap 2 zastąpiło ADR-0143 P1c, zostają 3a i 3b",
"0104":"Przyjęty (26.11); zostają Stare Miasto (E4), E5, E6 i S1",
"0111":"Przyjęty (29.11); zostają 3b–3f",
}.items():
    p=R+"adr/README.md"; L=open(p,encoding="utf-8").read().split("\n")
    i=[k for k,x in enumerate(L) if x.startswith(f"| [{n}](")]; assert len(i)==1
    c=L[i[0]].split(" | "); c[-1]=s+" |"; L[i[0]]=" | ".join(c); open(p,"w",encoding="utf-8").write("\n".join(L))
ed("adr/README.md",[("high: jak medium, własne SSR skreślone 22.12)","medium i high: własny marsz po ekranie z ADR-0143 P1c)")])
