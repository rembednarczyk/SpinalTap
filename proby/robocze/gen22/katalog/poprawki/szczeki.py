# Osie palców z pliku postaci i zginanie jak w grze (finger-curl.ts:7-13 zgięcie, :51-69 oś). Sprawdza, gdzie zbiegają się szczęki.
import json, struct, numpy as np
BEND={'Thumb':[.55,.45,.5],'Index':[1.2,1.45,.9],'Middle':[1.3,1.5,.95],'Ring':[1.35,1.5,.95],'Little':[1.4,1.5,.95]}
def load(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+n]); N=J['nodes']; par={c:i for i,x in enumerate(N) for c in x.get('children',[])}
    def M(i):
        x=N[i]; m=np.eye(4); q=x.get('rotation',[0,0,0,1]); a,b_,c,w=q
        R=np.array([[1-2*(b_*b_+c*c),2*(a*b_-c*w),2*(a*c+b_*w)],[2*(a*b_+c*w),1-2*(a*a+c*c),2*(b_*c-a*w)],[2*(a*c-b_*w),2*(b_*c+a*w),1-2*(a*a+b_*b_)]])
        m[:3,:3]=R*np.array(x.get('scale',[1,1,1])); m[:3,3]=x.get('translation',[0,0,0]); return M(par[i])@m if i in par else m
    return {x['name']:M(i)[:3,3]*1000 for i,x in enumerate(N) if 'name' in x and x['name'].startswith('J_Bip_L')}
rot=lambda k,a:(lambda K:np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K)(np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]]))
u=lambda v:v/np.linalg.norm(v)
down=np.array([0,-1.,0])
for f in ('base-female','ganger'):
    P=load(f'/home/user/SpinalTap/packages/app/public/models/{f}.vrm'); p=lambda s:P['J_Bip_L_'+s]
    H=p('Hand'); fwd=u(p('Middle1')-H); side=u(np.cross(fwd,down)); pal=np.cross(side,fwd) # pal: w stronę dłoni
    loc=lambda v:np.round([v@fwd,v@side,v@pal],1)
    ax={}
    for F in ('Thumb','Index','Ring'):
        to=u(u(p('Middle1')-p('Thumb1'))+.6*down) if F=='Thumb' else down
        ax[F]=u(np.cross(u(p(F+'2')-p(F+'1')),to))
    ang=lambda a,b:round(np.degrees(np.arccos(np.clip(a@b,-1,1))),1)
    print(f'== {f}: nasady względem nadgarstka [wzdłuż, w bok, ku dłoni] mm', {F:loc(p(F+"1")-H).tolist() for F in ax})
    print('kąt między osiami: wskazujący i serdeczny',ang(ax['Index'],ax['Ring']),' kciuk i wskazujący',ang(ax['Thumb'],ax['Index']))
    # A: trzy szczęki co 120° na głowicy r=30; każda na osi swojej kości; końce szczęk 78 mm wzdłuż przedramienia
    print('A, trzy szczęki co 120°, r 30, długość 78, oś z kości; położenie końca w przekroju [w bok, ku dłoni] i odległość od osi:')
    base={'Thumb':90.,'Index':210.,'Ring':330.}  # kąt na głowicy
    for deg in (0,40,80):
        o=[]
        for F,a in base.items():
            r=np.cos(np.radians(a))*side+np.sin(np.radians(a))*pal; q=30*r+rot(ax[F],np.radians(deg))@(78*fwd); o.append((F,[round(q@side),round(q@pal)],round(np.hypot(q@side,q@pal))))
        print('  ',deg,o)
    print('A z osią prostopadłą do promienia (czego trzeba, by się zeszły):',[(d,round(30-78*np.sin(np.radians(d)))) for d in (0,20,23,40)])
    # B: dwie równoległe szczęki na wskazującym i serdecznym po stronie grzbietu, kciuk naprzeciw; oś poprzeczna wspólna = oś serdecznego i wskazującego
    print('B, dwie szczęki (w bok ±16) 22 mm od osi po stronie grzbietu i kciuk naprzeciw 34 mm po stronie dłoni; zgięcie palców deg, kciuk 0,4 deg:')
    for deg in (0,20,30,40,80):
        c=[]
        for F,s in (('Index',16),('Ring',-16)):
            q=s*side-22*pal+rot(ax[F],np.radians(deg))@(78*fwd); c.append(q)
        t=34*pal+rot(ax['Index'],-np.radians(.4*deg))@(60*fwd)
        t2=34*pal+rot(ax['Thumb'],np.radians(.4*deg))@(60*fwd)
        print('  ',deg,'palce',[loc(q).tolist() for q in c],'rozstaw',round(abs((c[0]-c[1])@side)),'| kciuk z osią równoległą',loc(t).tolist(),'| kciuk z osią z gry',loc(t2).tolist(),'| prześwit',round(t@pal-np.mean([q@pal for q in c])))
    # C: układ przyjęty. Szczęka = jedna sztywna bryła na kości nasady palca (Index1, Ring1), pełna pięść gry = 69° i 77°. Szczęka naprzeciw stoi na kości dłoni, bez ruchu.
    print('C, szczęki 60 mm sztywne na Index1 i Ring1, szczęka stała na Hand; końce przy zamknięciu 0..1:')
    end={}
    for a in (0,.25,.5,.75,1):
        r=[loc(p(F+'1')-H+rot(ax[F],BEND[F][0]*a)@(60*fwd)) for F in ('Index','Ring')]; end[a]=np.mean(r,0); print('  ',a,[q.tolist() for q in r],'różnica między szczękami',np.round(np.abs(r[0]-r[1]),0).tolist())
    s=end[1]; print('   stała szczęka: koniec w',np.round([s[0]-22,s[1],s[2]],0).tolist(),'(22 mm bliżej nadgarstka: połowa grubości dwóch szczęk i guma); prześwit końców:',{a:round(float(np.linalg.norm(end[a]-(s-[22,0,0]))-22)) for a in end})
