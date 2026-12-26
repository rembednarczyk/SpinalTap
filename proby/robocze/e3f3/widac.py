"""widac.py KTO co-ile klipy pozy:plik...: spodnie przed plachta cm2 w klatkach (najw, suma, ile klatek>0)"""
import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/e3f3')
from lib import *
from multiprocessing import Pool
who,ile=sys.argv[1],int(sys.argv[2]); clips=ruch.CLIPS if sys.argv[3]=='-' else sys.argv[3].split(',')
def one(a):
    spec,clip=a; pk,path=spec.split(':'); b=gc.Ubrany(path); P=poses(pk,who,path.split('/')[-1][:-4],clip)
    v=[(k,ruch.seen(b,P[k])) for k in range(0,len(P),ile)]
    ins=[round(gc.inside(b,P[k]),1) for k in range(0,len(P),ile*5)]
    return f'{spec.split("/")[-1]:20} kto {who} {clip:14} najw {max(x for _,x in v):.2f} w {sum(x>0 for _,x in v)}/{len(v)} klatkach {[(k,x) for k,x in v if x>0][:12]} w spodniach {max(ins)}'
if __name__=='__main__':
    with Pool(2) as p:
        for r in p.imap(one,[(s,c) for s in sys.argv[4:] for c in clips]): print(r,flush=True)
