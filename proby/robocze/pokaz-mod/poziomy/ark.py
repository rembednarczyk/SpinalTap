import os,sys
D=os.path.dirname(os.path.abspath(__file__))+'/'; src=open(D+'arkusze.py').read().split("if len(sys.argv) > 1:")[0]; __file__=D+'arkusze.py'; exec(src)
T.update({1:('1. Z odzysku','części z kilku protez, rdza, brak palca'),2:('2. Seryjna','szary plastik, wymieniona płyta'),3:('3. Służbowa','zamknięty bark, numer firmy'),4:('4. Na miarę','porcelana i złoto')})
P4=(1,2,3,4); k=lambda z,w:(lambda n:K(z,n,w))
arkusz(D+'ark-poziomy.png','Jedna proteza ręki, cztery poziomy zamożności',P4,[k('stroj','cala'),k('glowny','reka'),k('zbliz','dlon'),k('zbliz','zgiety')],['Z ubraniem','Cała ręka','Dłoń','Łokieć zgięty o 90 stopni'])
