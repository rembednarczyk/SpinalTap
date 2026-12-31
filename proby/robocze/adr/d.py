f=F("docs/adr/0132*.md")
f.r("| E8a, E13 |","| E8a; od szóstego pliku E13 |")
f.r("zamyka G-585, G-590 i G-2040 |","zamyka G-585 i G-590, rozstrzyga mipmapy z G-2040 |")
f.w()
g=F("docs/adr/README.md")
import re
def row(n,**k):
    L=g.t.split("\n"); i=[j for j,x in enumerate(L) if x.startswith(f"| [{n}](")][0]
    c=L[i].rsplit(" | ",1); d,s=c[0],c[1]
    for a,b in k.get("d",[]):
        assert d.count(a)==1,(n,a); d=d.replace(a,b)
    L[i]=d+" | "+k["s"]+" |"; g.t="\n".join(L)
g.r("(101, decyzja użytkownika 18.12)","(102, decyzja użytkownika 18.12)")
row("0075",s="Przyjęty (7.11); został etap 3 (zabicie 0,8 s), po porcji obsady z ADR-0145",d=[("własny ragdoll na verletach dla każdej śmierci postaci (bez silnika fizyki, budżet wywołań bez zmian, 3 ciała na telefonie), miejsce zwłok do symulacji komendą `settle-body`; zwłoki leżą do 40 m od gracza z limitem i znikają poza kadrem; zapis bez zmian w etapach 1–4; 5 etapów","bezwładne ciała tylko przy potrąceniach (użytkownik 22.12, ADR-0118), zwłoki po każdej śmierci w symulacji (ADR-0119)")])
row("0076",s="Wdrożony; resztka w ADR-0132 (limit pamięci w MiB E13, tłum T1–T7); czeka na ocenę lżejszych tekstur na telefonie przez użytkownika",d=[("maksymalna różnorodność w spójnym stylu VRoid","maksymalna różnorodność (od 22.12 nowy styl z generatora zamiast stylu VRoid)"),("do 80 MiB, każda","każda"),("; 5 etapów; druga tura","; druga tura"),(", wyższe limity wywołań dla postaci, tłum z modelami VRoid w pobliżu kamery (LOD)",", wyższe limity wywołań dla postaci")])
row("0086",s="Przyjęty (15.11); zostają U3–U5, a U1, U2 i U6 robi ADR-0132 (E10, E11)")
row("0132",s="Przyjęty (19.12), przepisany 22.12; E1–E4, E6 i E7 w main (Mori w grze od 29.12), trwa E8s (Seki, runda 6), zostają E5, E8a–E13, partie K0–K15 i tłum T1–T7")
row("0138",s="Przyjęty (22.12); jeszcze nic w kodzie, E1 można zaczynać, wersja ruchoma po ocenie użytkownika")
row("0145",s="Przyjęty (29.12); u Seki na stałe (#2211), trwa reszta obsady, potem reguła dłoni, wyjątki Moriego i odłożone poprawki")
L=g.t.split("\n"); L=[x for x in L if not x.startswith("| [0125](")]; g.t="\n".join(L)
g.w()
h=F("docs/adr/archiwum/README.md")
L=h.t.split("\n"); i=[j for j,x in enumerate(L) if re.match(r"\| \[(\d{4})\]",x) and int(x[3:7])<125][-1]
L.insert(i+1,"| [0125](0125-walka-wrecz-z-klipow-mixamo.md) | Walka wręcz z klipów Mixamo (pięści na slocie 3) | 16.12 | #1768, #1778, #1781 … #2066 (10 PR-ów) |")
h.t="\n".join(L); h.w()
