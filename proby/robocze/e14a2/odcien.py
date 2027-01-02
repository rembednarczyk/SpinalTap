from lib import *
sys.path.insert(0,SEKI+'/..')
import paint,bodylines
FI=np.array([0,40,80,120,160,200,220,255.]);DR=np.array([[0,7,28,67,125,206,255],[0,8,29,69,130,214,255],[0,9,35,82,153,254,256]],float)
slope=np.diff(DR,axis=1)/np.diff(FI[:7])
def back(c):
    o=np.zeros(3)
    for k in range(3):
        for i in range(6):
            o[k]+=(slope[k,i]-(slope[k,i-1] if i else 0))*max(c[k]-FI[i]/255,0)
    return o
E=np.array([.299,.587,.114]);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def game(F):
    c=F/255;d=back(c);s=c@E;q=np.minimum(d*(s/max(d@E,.004))**.5,1);c=c+(q-c)*(1-ss(.62,.78,s))
    s=c@E;return np.clip(c*(1+.5*(1-s)*(s-.3)),0,1)
b=pickle.load(open('cialo.pkl','rb'))[0]
im=np.asarray(b.image.convert('RGB')).reshape(-1,3);u,n=np.unique(im,axis=0,return_counts=True);fl=u[n.argmax()].astype(float);print('skóra w pliku',fl,'w grze',game(fl))
inv=lambda F:np.array([np.interp(F[k],paint.FILE,paint.SEEN[k]) for k in range(3)])
raw=inv(fl);f=lambda s:game(paint.film((raw*np.array(s)).clip(0,255)))/game(fl)
print('przed filmem',raw,'teraz',f(bodylines.SHADE),'z obrazu .925 .824 .804')
from scipy.optimize import least_squares
T=np.array([.86/1.1,.72,.71/1.01]);r=least_squares(lambda s:f(s)-T,[.6,.55,.55],bounds=(.2,1),diff_step=.02);print('cel',T,'mnożnik',r.x,f(r.x))
for nm in('SOFT','MIDDLE','DARK'):print(nm,f(getattr(bodylines,nm)))
