"""Kształt ciała dorosłej kobiety jako parametry (metry). Jedyne miejsce, w którym zmienia się figura; reszta (spodnie, wagi) idzie za ciałem.
Układ: y w górę, przód z<0, lewa strona Seki x<0. Punkty odniesienia (wysokości) są z szkieletu, więc funkcja działa na każdym ciele VRoid."""
import numpy as np
SEKI=dict(posladki=.0295,biodra=.0105,udo=.0045,udo_przod=.004,talia=.010,ledzwie=.003,lydka=.000,udo_bok=.0055)
ZERO={k:0. for k in SEKI}
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def g(x,c,sd,sg): return np.exp(-.5*((x-c)/np.where(x<c,sd,sg))**2) # niesymetryczny dzwon: sd w dół, sg w górę
def ksztalt(P,p=SEKI,uda=.870,kolano=.518,talia=1.055,ux=.077):
    """Przesuwa punkty ciała. uda, kolano: wysokość stawów; talia: najwęższe miejsce; ux: odległość stawu biodra od osi."""
    P=np.asarray(P,float).copy();x,y,z=P.T;a=np.abs(x);s=np.where(x<0,-1.,1.);m=a<.24 # bez rąk
    L=uda-kolano;h=lambda t:kolano+t*L # wysokość jako część uda: 0 kolano, 1 staw biodrowy
    tyl=ss(-.015,.045,z);prz=ss(-.02,.04,-z)
    # pośladek: najdalej z tyłu tuż poniżej stawu, łagodnie w górę do lędźwi, szybciej w dół do fałdu nad udem
    ey=g(y,h(.912),.040,.036);ex=np.exp(-.5*((a-ux*.86)/.050)**2);dz=p['posladki']*ey*ex*tyl
    # biodro: na boki od talii do połowy uda, najszerzej na wysokości krętarza
    bx=(p['biodra']*g(y,h(1.02),.036,.045)-p['udo_bok']*g(y,h(.76),.055,.038))*ss(.055,.125,a) # najszerzej ok. 0,86 m, niżej udo schodzi się ku kolanu
    # udo: pełniejsze dookoła, od środka tylko w połowie (nogi się nie zlewają), zanika nad kolanem
    cx=np.interp(y,[.30,.52,.70,.87],[.054,.057,.072,.077]);cz=np.interp(y,[.30,.50,.62,.87],[.034,.016,0,-.002]);dx,dz_=a-cx,z-cz;r=np.hypot(dx,dz_)+1e-6
    eu=ss(h(.10),h(.55),y)*(1-ss(h(.80),h(1.02),y));wn=np.where(dx<0,1-.75*(-dx/r),1.);ru=p['udo']*eu*wn
    fu=p['udo_przod']*g(y,h(.55),.07,.09)*prz
    # talia i lędźwie: talia minimalnie pełniejsza po bokach, krzywizna w dole pleców głębsza
    et=g(y,talia,.045,.05);tx=p['talia']*et*ss(.03,.08,a)*(1-ss(1.13,1.17,y));lz=p['ledzwie']*g(y,talia-.045,.035,.05)*tyl
    # łydka: brzusiec z tyłu, wyżej niż połowa podudzia
    ly=p['lydka']*g(y,kolano-.125,.075,.045)*ss(-.01,.04,dz_)
    P[:,0]+=np.where(m,s*(bx+tx+ru*dx/r),0);P[:,2]+=np.where(m,dz-fu-lz+ly+ru*dz_/r,0);return P
