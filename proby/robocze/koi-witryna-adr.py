import glob
p=glob.glob("docs/adr/0143*.md")[0]; s=open(p).read()
a="- `?look=elewacje` zostaje po P2, dopóki P3a nie wejdzie dla gracza.\n"
assert s.count(a)==1
n="""- **Stan P4, porcja koi-witryna (28.12), akwarium i szyld Neon Koi, za `?look=okna` i w `?look=full`; obraz przyjęty 28.12.** Rzeźba karpia, hologram i patronka idą w następnych porcjach.
  - **Akwarium** (`npr/koi-pond.ts`, gałąź w `facadeRoom`): trzy pierwsze okna ściany pokazują wodę z siedmioma karpiami zamiast wnętrza baru, bez nowych brył i tekstur. Ścianę poznaje `mapcity/koi-wall.ts`, a shader czyta ją ze środka przedziału ziarna w `uv2.y` (0,25 zamiast 0,5), więc ziarno, światło i roleta innych okien się nie zmieniają. Jasność szyb na procesorze ok. 0,61 w nocy i 0,65 tego w dzień. Ruch cały do 70 m, od 120 m płaska woda. Zegar postaci: w pauzie i w zatrzymanej grze ryby stoją.
  - **Szyld** (`renderer/koi-sign-plan.ts`): litery i mały karp z rurek w koralu i różu na blasze z łuską. Dwie wersje, `scales` (w grze) i `wave`, za stałą `KOI_SIGN` do wyboru użytkownika. Rurki 1,45 i 1,73 m², z karpiem A (3,6 m²) 1,9 i 2,0% ściany.
  - **Miejsce szyldu jest w danych gry** (`interiors.ts`): między łukami nad oknami a parapetami piętra, więc zwykły wygląd też ma go wyżej, ze starą tablicą. Tablica banku (`venue-plan.ts`) wisi nad oknem banku.
  - Pomiary i testy są w opisie PR. Telefon i prawdziwa karta graficzna nie były mierzone.
"""
s=s.replace(a,n+a); open(p,"w").write(s)
