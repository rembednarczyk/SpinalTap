import json,sys,math
from PIL import Image,ImageDraw
C=json.load(open('clips.json'))
B=[(0,1),(1,2),(2,3),(3,4),(0,5),(5,6),(6,7),(7,8),(0,9),(9,10),(10,11),(11,12),(2,13),(13,14),(14,15),(2,16),(16,17),(17,18)]
def draw(clip,f,cam,w=200,h=224):
    J=C[clip]['fr'][min(f,len(C[clip]['fr'])-1)]; im=Image.new('RGB',(w,h),(45,48,66)); d=ImageDraw.Draw(im)
    def P(p):
        x,y,z=p
        if cam=='side': u=z-.0; dep=x
        else: u=(z-x)*.707 ; y=y-(x+z)*.707*.35
        return (w*.5+u*w*.3, h*.84-y*w*.5*.6*1.5)
    for i in range(-4,5):
        for a,b in(((i/2,0,-2),(i/2,0,2)),((-2,0,i/2),(2,0,i/2))): d.line([P(a),P(b)],fill=(80,84,105))
    for a,b in B:
        if J[a] and J[b]:
            c=(90,170,255) if a in(5,6,7,13,14) or b in(5,13) else (255,150,90) if a in(9,10,11,16,17) or b in (9,16) else (240,240,240)
            sa=(J[a][0],0,J[a][2]); sb=(J[b][0],0,J[b][2]); d.line([P(sa),P(sb)],fill=(15,15,25),width=4)
            d.line([P(J[a]),P(J[b])],fill=c,width=4)
    d.text((3,3),f'{f} {f/30:.2f}s',fill='yellow'); return im
rows=[('death from back headshot.fbx','side',[0,5,10,16,22,28,34,40,48,56,64,70,76,82,90,98,106,111]),
('death from right.fbx','skos',[0,4,8,14,20,26,32,38,44,50,56,62,68,74,80,86,92,99]),
('death crouching headshot front.fbx','skos',list(range(0,54,3))),('Crouch Death.fbx','skos',list(range(0,72,4)))]
S=Image.new('RGB',(9*178,8*200))
for r,(c,cam,F) in enumerate(rows):
    for k,f in enumerate(F): S.paste(draw(c,f,cam,178,200),(k%9*178,(r*2+k//9)*200))
S.save('stick.png')
