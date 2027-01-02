import re,json
K='/tmp/claude-0/s/999399459739/scratchpad/pm/upadki/'
def sec(f,w):
    on=False;o=[]
    for l in open(K+f):
        if l.startswith('=='): on=l.startswith('== '+w+' '); continue
        if on:
            m=re.search(r'^\s*(\d+) ([\d.]+) bio\s+(-?\d+).*?bark\s*(-?\d+) z\s*(-?\d+).*?\|L kol\s*(-?\d+) z\s*(-?\d+) but\s*(-?\d+) pal\s*(-?\d+).*?\|P kol\s*(-?\d+) z\s*(-?\d+) but\s*(-?\d+) pal\s*(-?\d+).*?gl\s*(-?\d+) tu\s*(-?\d+) no\s*(-?\d+).*min\s*(-?\d+)',l)
            o.append((float(m[2]),)+tuple(int(m[i]) for i in range(3,18)))
    return o
H='t bio bark barkz Lkol Lkolz Lbut Lpal Pkol Pkolz Pbut Ppal gl tu no min'.split()
for f,w,st in (('k2.txt','kaito tylglowa',3),('k2.txt','hana tylglowa',3),('k2.txt','kaito prawo',3),('k2.txt','hana lewo',3),('k3.txt','kaito kucki',1),('k3.txt','hana kucki',1)):
    print(w);print(' '.join(f'{h:>5}' for h in H))
    for r in sec(f,w)[::st][:36]: print(' '.join(f'{x:>5}' for x in r))
C=json.load(open('../upadki5b/clips.json'))
for c,st in (('death from back headshot.fbx',5),('death from right.fbx',5),('death crouching headshot front.fbx',3)):
    J=C[c]['J'];print(c,'hips y z | Lknee y x z Ltoe y x z | Rknee, Rtoe')
    for k,fr in list(enumerate(C[c]['fr']))[::st]:
        g=lambda n:'%4d %4d %4d'%(fr[J.index(n)][1]*100,fr[J.index(n)][0]*100,fr[J.index(n)][2]*100)
        print('%.2f'%(k/30),g('Hips'),'|',g('LeftLeg'),'|',g('LeftToeBase'),'|',g('RightLeg'),'|',g('RightToeBase'))
