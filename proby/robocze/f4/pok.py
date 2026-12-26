import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/f4'); from szyb import *
B=Baza()
for n in sys.argv[1].split(','):
    for w in sys.argv[2].split(','): print(n,w,pokaz(B.licz(n,w)),flush=True)
