p='/tmp/claude-0/s/999399459739/scratchpad/pr-0132-plaszcz.md'; s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,a; s=s.replace(a,b)
r("## Co jest\n","""**Czekają na decyzję użytkownika dwa niespełnione progi obrazu i koszt:** czarna kreska przy pasie w kucaniu u kobiety (do 2,5 cm przy progu 1) i najjaśniejszy ton w jednym ujęciu (2,51 przy progu 2,5). Ostatniego filmu (film5) użytkownik jeszcze nie ocenił.

## Co jest
""")
r("## Pomiar na kadrach przyjętego filmu","## Pomiar na kadrach ostatniego filmu")
r("Oba płaszcze, co dziesiąta klatka chodu, biegu, zwrotu i kucania:","Oba płaszcze, co dziesiąta klatka chodu, biegu, zwrotu i kucania. Chód, bieg i zwrot nagrano przed dwiema ostatnimi poprawkami kucania; poły w biegu, zwrocie i siadzie leżą w obecnym kodzie tak samo (0,0 mm).")
r("w pozostałych do 2,48 (próg 2,5);","w pozostałych do 2,48: **próg 2,5 w tym jednym niespełniony**;")
r("**Próg niespełniony co do litery:** czarna","**Próg niespełniony:** czarna")
r("na przednim brzegu przy spodniach. Obraz został z tym przyjęty.","na przednim brzegu przy spodniach, a w kilku klatkach także mała ciemna plamka w zagięciu. Czeka na decyzję użytkownika.")
r("""- Mutacje na GitHubie: 110 ze 110 zgodnych""","""- Mutacje na GitHubie: 112 ze 112 zgodnych w dwóch przebiegach (ostatnie 12 po zmianie testów kroku)""")
r("- Testy: `coat-flaps`,","- Poślizg brzegu i opór powietrza sprawdzane krokiem 1/60, 1/90 i 1/145 s, bo stała 1/60 w ich miejscu psuła bieg przy 145 klatkach (165 zamiast 19 mm od przebiegu przy 30).\n- Testy: `coat-flaps`,")
open(p,'w').write(s)
