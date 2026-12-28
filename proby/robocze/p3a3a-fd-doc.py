P='/tmp/claude-0/s/999399459739/scratchpad/pr-p3a3a.md'
A='/home/user/SpinalTap/.claude/worktrees/malunek/docs/adr/0143-pelna-moc-kierunek-obrazu-miasta.md'
def ed(p,rs):
    s=open(p).read()
    for a,b in rs:
        assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
    open(p,'w').write(s)
ed(P,[
('Pas gaśnie z odległością cały naraz: żebra widać do ok. 27 m, ramkę do ok. 32 m.','Pas gaśnie z odległością cały naraz. Przy obrazie o 720 wierszach żebra widać do ok. 53 m, a ramkę do ok. 62 m; przy 1080 wierszach do ok. 80 i 94 m, przy 360 (tak robiono pomiary i część zdjęć) do ok. 27 i 31 m. To wyliczenie z progów dla kąta widzenia 60 stopni i patrzenia na wprost.'),
('Goła cegła zajmuje 0,40–1,17% frontu na dwunastu frontach. Klinika, apteka obok i Ramen mają po trzy szerokie miejsca, razem 2,15–2,59% frontu, żeby cegła czytała się z ulicy.','Goła cegła zajmuje 0,49–1,50% frontu na jedenastu domach. Klinika (2,38%), apteka obok (2,66%) i Ramen (2,70%) mają szersze miejsca, trzy albo cztery na dom, żeby cegła czytała się z ulicy. To udział policzony z shadera na prawdziwej teksturze wzorów, co 2 cm, bez szyb. Do 0,5 punktu z tego zasłaniają szyldy i skrzynki. Plan rozmieszczenia wstawek liczy te same miejsca jako gładkie elipsy, bez poszarpanego brzegu, i wychodzi mu mniej: 0,40–1,17 i 2,17–2,59%.'),
('- Wobec stanu sprzed poprawki obrazu (d723be256) koszt','- Rozrzut między maszynami jest duży: wcześniejszy pomiar `low` wobec main, na wersji z warunkami w shaderze (commit 9804d3613), dał +20,6 i +19,6%. Bezpośrednie porównanie obu wersji nie pokazuje, żeby tamta była szybsza, więc różnica to raczej maszyna niż kod.\n- Wobec stanu sprzed poprawki obrazu (d723be256) koszt'),
('całe zużycie ściany to 16–18% klatki','całe zużycie ściany to 16–19% klatki'),
])
ed(A,[
('Goła cegła zajmuje od 0,40 do 1,17% frontu. Klinika, apteka obok i Ramen (`FacadeDesign.bare`, stan 0,75) mają po trzy szerokie miejsca, razem 2,1 do 2,6% frontu, żeby stara cegła czytała się z ulicy.','Goła cegła zajmuje od 0,49 do 1,50% frontu na jedenastu domach. Klinika, apteka obok i Ramen (`FacadeDesign.bare`, stan 0,75) mają szersze miejsca, trzy albo cztery na dom, razem 2,38 do 2,70% frontu, żeby stara cegła czytała się z ulicy. To liczby z shadera, bez szyb; plan wstawek (`facade2077/spots.ts`) liczy te same miejsca jako elipsy bez poszarpanego brzegu, czyli 0,40 do 1,17 i 2,17 do 2,59%.'),
('na `low` +33 do 36%. Na `low` zużycie ściany to 16 do 18% klatki','na `low` +33 do 36% (na innej maszynie, wersja z warunkami w shaderze, ok. +20%). Na `low` zużycie ściany to 16 do 19% klatki'),
])
