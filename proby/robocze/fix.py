import glob
def r(pat,a,b):
    f=glob.glob(pat)[0]; t=open(f,encoding="utf-8").read()
    assert t.count(a)==1,(f,a,t.count(a)); open(f,"w",encoding="utf-8").write(t.replace(a,b))
r("docs/adr/0143*","Najpierw budujemy całość, potem ujmujemy po pomiarze części (24.12).","Wynik pomiaru nie wstrzymuje budowy kolejnych etapów, a gdy telefon nie wyrobi, ujmujemy z gotowego efektu (24.12).")
r("docs/adr/0143*","latarnie i bruk z detalem jak w wizji | M | P3a |","latarnie i bruk z detalem jak w wizji | M | ocena wzorcowego fragmentu |")
r("docs/adr/0079*","a jego budowa idzie dalej (24.12).","a jego budowa idzie dalej (24.12). Liczba ludzi w mieście zmienia się tylko za zgodą użytkownika (24.12).")
r("docs/adr/0141*","gracz widzi stan gangu w dzielnicy na mapie, przy wejściu i po zmianie. Projekt:","gracz widzi na ekranie urazę gangu w dzielnicy. Według projektu: na mapie, przy wejściu i po zmianie stanu. Projekt:")
r("docs/adr/0145*","| 1 (zrobione 29.12, #2211) |","| 1 (zrobione 30.12, #2211) |")
r("docs/adr/0068*","| scalenie #2218 (podesty i stopnie tych samych schodów, G-849) |","| nic: podesty i stopnie tych samych schodów są w main od 31.12 (#2218, G-849) |")
q="docs/plany/kolejka-adr-22-12.md"
r(q,"| scalenie #2218 (te same schody) |","| nic; podesty tych schodów są w main (#2218) |")
r(q,"| 238 | luźne | 0132 T2 | nowy tłum za parametrem startu | L | T1 |","| 238 | luźne | 0132 T2 | nowy tłum za parametrem startu | L | T1; 0031 H11, jeśli korzysta z `CharacterRig` |")
r("docs/adr/0132*","| T2 | nowy tłum za parametrem startu, wszystkie czynności | L | T1 |","| T2 | nowy tłum za parametrem startu, wszystkie czynności | L | T1; H11 z ADR-0031, jeśli korzysta z `CharacterRig` (dawny warunek ADR-0076 etapu 6) |")
r("docs/adr/0132*","- **E10, warunki z ADR-0086 U1 i U2:**","- **T5, warunek z ADR-0101 2e:** kucharze i bariści mają fartuch, a żaden sprzedawca nie zmienia wyglądu między wczytaniami.\n- **E10, warunki z ADR-0086 U1 i U2:**")
r("docs/plany/elewacje-2077.md","| **P3c** | Stare Miasto: Sieć, Ganek, skromny Wielki porządek i Fala, SAKE i DENKI | M | P3b |","| **P3c** | Stare Miasto: Sieć, Ganek, skromny Wielki porządek i Fala, SAKE i DENKI | M | P3b i Brama Krakowska (ADR-0143, P3c-brama) |")
