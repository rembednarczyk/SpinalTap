import sys,json
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob')
import wz,numpy as np,garmentcheck as gc
for f in sys.argv[1:]:
    b=gc.Ubrany(wz.O+f+'.vrm'); belt=json.load(open(wz.O+f+'.json'))['pasek_m']; print(f,'belt',belt)
    c=(b.layer=='plaszcz')&np.isin(b.piece,('przod_L','plecy_L','przod_R','plecy_R'))
    tr=(b.layer=='spodnie')|((b.layer=='koszula')&np.isin(b.piece,('przod','plecy')))|(b.layer==gc.SKIN)
    def cut(tri,y):
        q=b.p[tri]; o=[]
        for i,j in ((0,1),(1,2),(2,0)):
            a,d=q[:,i],q[:,j]; k=(a[:,1]-y)*(d[:,1]-y)<0; s=((y-a[k,1])/(d[k,1]-a[k,1]))[:,None]; o.append(a[k]+s*(d[k]-a[k]))
        return np.concatenate(o)
    print('  y-belt  bok(maxx)  tyl(maxz) przy|x|<.06 | cialo bok tyl')
    for dy in (.40,.35,.3,.25,.2,.15,.1,.06,.03,.01,-.01,-.03,-.06,-.1,-.15,-.2,-.3,-.45):
        s=cut(b.t[c],belt+dy); w=cut(b.t[tr],belt+dy); w=w[np.abs(w[:,0])<.25]
        print('  %+.2f  %.1f  %.1f | %.1f %.1f'%(dy,s[:,0].max()*100,s[np.abs(s[:,0])<.06,2].max()*100,w[:,0].max()*100,w[np.abs(w[:,0])<.08,2].max()*100))
