"""Jednorazowe przeniesienie poprawek do kopii skryptów (z oryginałów w katalogu wyżej)."""
import re
Z='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/spodnie-2/'
def zm(f,L):
    s=open(Z+f).read().replace('stroj/spodnie-2/','stroj/spodnie-2/po/')
    for a,b in L: assert s.count(a)==1,(f,s.count(a),a[:70]);s=s.replace(a,b)
    open(Z+'po/'+f,'w').write(s)
zm('figura.py',[
 ("SEKI=dict(posladki=.033,biodra=.005,udo=.0045,udo_przod=.004,talia=.010,ledzwie=.003,lydka=.004)","SEKI=dict(posladki=.0295,biodra=.0105,udo=.0045,udo_przod=.004,talia=.010,ledzwie=.003,lydka=.000,udo_bok=.0055)"),
 ("ey=g(y,h(.865),.030,.044)","ey=g(y,h(.912),.040,.036)"),
 ("bx=p['biodra']*g(y,h(.90),.075,.050)*ss(.055,.125,a)","bx=(p['biodra']*g(y,h(1.02),.036,.045)-p['udo_bok']*g(y,h(.76),.055,.038))*ss(.055,.125,a) # najszerzej ok. 0,86 m, niżej udo schodzi się ku kolanu"),
])
zm('kroj_po.py',[
 ("    W=weights(P);k=np.nonzero((P[:,1]>.36)","    W=weights(P) # pomocnicza kość uda stoi sztywno na udzie: razem jest najwyżej pięć wpływów, a plik mieści cztery\n    W=scal(W);k=np.nonzero((P[:,1]>.36)"),
 ("_w={}\n","_w={}\ndef scal(W):\n    W=W.copy();c=base()['ix']\n    for s in 'LR': W[:,c[f'J_Bip_{s}_UpperLeg']]+=W[:,c[f'J_Sec_{s}_UpperLeg']];W[:,c[f'J_Sec_{s}_UpperLeg']]=0\n    return W\n"),
 (".sum(1).astype(np.float32);_w['kd']",".sum(1).astype(np.float32);_w['W']=scal(_w['W']);_w['kd']"),
 ("same=np.sign(x)==np.sign(Q[:,:1]);mix=ss(.76,.90,Q[:,1])[:,None]","same=np.sign(x)==np.sign(Q[:,:1]);mix=np.maximum(ss(.76,.90,Q[:,1]),(1-ss(.0,MIX,np.abs(Q[:,0])))*ss(.752,.800,Q[:,1]))[:,None]"),
 ("XS=(-1,1)","MIX=.046 # m: w pasie tej szerokości od osi wagi lewej i prawej nogi przechodzą w siebie (krok w wykroku)\nXS=(-1,1)"),
])
