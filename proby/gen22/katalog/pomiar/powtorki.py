# Oczekiwana liczba par z tą samą cechą wśród n osób w kadrze, przy m wariantach (losowo, bez reżyserii)
import math
for n in (26,46):
  for name,m in [("24 głowy",24),("24 głowy × 6 fryzur",144),("× 8 zestawów góry × 5 dołu",5760),("× 12 palet",69120)]:
    e=n*(n-1)/2/m; print(n,name,m,"par:",round(e,3),"szansa choć jednej:",round(1-math.exp(-e),3))
