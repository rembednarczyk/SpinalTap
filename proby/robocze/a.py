from k import *
for n in ['zdobienia','prog','mega','dachy']:
    print(n,g(n).size,v(n).size); col([v(n),g(n)],'p-%s.png'%n)
