import re
src=open('/tmp/claude-0/s/999399459739/scratchpad/0132-e4/pod/szew.py').read().split("print('---')")[1].split('for k in range(0,7)')[0]
pre=open('/tmp/claude-0/s/999399459739/scratchpad/0132-e4/pod/szew.py').read().split("for k in range(-6,6)")[0]
exec(pre+src)
ht=t[one[at[t]][:,:,1].min(1)<1.49]
el,ga,ma=gb.gcard.read('elements'),gb.gcard.read('garments'),gb.gcard.read('materials')
made=gb.tailor.dress(who,ga['koszula'],el,ma,who.card,[])
print({k:len(e.t) for k,e in made.items()})
for k in range(-6,6):
    w=k*np.pi/6
    print(k*30)
    for nm,(P,T) in {'glowa':(one,at[ht]),'cialo':(sp,s.t),'karczek':(made['karczek'].p,made['karczek'].t),'przod':(made['przod'].p,made['przod'].t),'plecy':(made['plecy'].p,made['plecy'].t)}.items():
        h=prof(P,T,w,1.33,1.48); h=h[::max(1,len(h)//9)]; print('  ',nm,' '.join(f'{y*1000:.0f}/{r*1000:.0f}' for y,r in h))
