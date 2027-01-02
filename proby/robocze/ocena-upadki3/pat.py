import json
from PIL import Image,ImageDraw
J=json.load(open('J.json'));K=json.load(open('kosci.json'))
B=[(0,1),(1,3),(3,4),(4,5),(4,7),(7,8),(8,9),(4,31),(31,32),(32,33),(0,54),(54,55),(55,56),(56,57),(0,59),(59,60),(60,61),(61,62)]
rows=[('kaito/upadek-kucki-lewo-tulow',range(8,26,2),0),('kaito/upadek-stoi-lewo-tulow',range(8,62,6),0),('kaito/upadek-kucki-przod-tulow',range(8,44,4),2),('kaito/upadek-kucki-przod-glowa',range(8,44,4),2)]
W=170;im=Image.new('RGB',(W*9,190*6),'white');dr=ImageDraw.Draw(im)
def fig(ox,oy,P,ax,c):
    pass
for r,(k,fr,ax) in enumerate(rows):
    for n,i in enumerate(fr):
        p=J[k][i];ox,oy=n*W,r*190+170;T=lambda q:(ox+W/2+(q[ax])*75,oy-q[1]*85)
        dr.line((ox,oy,ox+W,oy),fill='gray')
        for a,b in B:dr.line((*T(p[a]),*T(p[b])),fill='red' if a>=54 and a<59 else 'blue' if a>=59 else 'black',width=3)
        x,y=T(p[5]);dr.ellipse((x-8,y-16,x+8,y),outline='black');dr.text((ox+4,oy-165),f'{k[:30]} {(i-9)/30:.2f}s' if n==0 else f'{(i-9)/30:.2f}s',fill='black')
H=[('Hips','Spine'),('Spine','Neck'),('Neck','Head'),('Neck','LeftArm'),('LeftArm','LeftForeArm'),('LeftForeArm','LeftHand'),('Neck','RightArm'),('RightArm','RightForeArm'),('RightForeArm','RightHand')]+[(a,b) for s in('Left','Right') for a,b in (('Hips',s+'UpLeg'),(s+'UpLeg',s+'Leg'),(s+'Leg',s+'Foot'),(s+'Foot',s+'ToeBase'))]
for r,(k,ax,st,sg) in enumerate([('deathRight',0,7,-1),('deathCrouchFront',1,6,-1)]):
    for n in range(9):
        i=n*st;p=K[k]['k'][i];ox,oy=n*W,(4+r)*190+170
        T=lambda q:(ox+W/2+sg*(q[ax])*75,oy-q[2]*85)
        dr.line((ox,oy,ox+W,oy),fill='gray')
        for a,b in H:dr.line((*T(p[a]),*T(p[b])),fill='red' if 'Left' in b and ('Leg' in b or 'Foot' in b or 'Toe' in b) else 'blue' if 'Right' in b and('Leg' in b or 'Foot' in b or 'Toe' in b) else 'black',width=3)
        dr.text((ox+4,oy-165),f'WZOR {k} {i/30:.2f}s' if n==0 else f'{i/30:.2f}s',fill='black')
im.save('pat.png')
