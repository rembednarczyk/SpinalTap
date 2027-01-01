from PIL import Image,ImageDraw
def sheet(names,out,crop):
    rows=[]
    for n in names:
        for side in("przed","po"):
            try: im=Image.open(f"v-e14i2-shots/{side}/{n}.png").convert("RGB")
            except FileNotFoundError: continue
            w,h=im.size; im=im.crop((0,int(h*crop[0]),w,int(h*crop[1]))); im=im.resize((1600,int(im.height*1600/w)),Image.LANCZOS); ImageDraw.Draw(im).text((5,5),n+" "+side,fill=(255,0,0)); rows.append(im)
    o=Image.new("RGB",(1600,sum(r.height for r in rows))); y=0
    for r in rows: o.paste(r,(0,y)); y+=r.height
    o.save(out); print(o.size)
sheet(["pm","gbieg","gkuca","gcel"],"v-e14i2-a.png",(0.05,0.75))
sheet(["sbieg","skuca","schod","sbieg0","skuca0"],"v-e14i2-b.png",(0.05,0.8))
# pink/burgundy pixels
import colorsys
for n in["pm","gang","gbieg","gkuca","gcel"]:
    for side in("przed","po"):
        im=Image.open(f"v-e14i2-shots/{side}/{n}.png").convert("RGB"); c=0
        for r,g,b in im.getdata():
            if r>60 and r>1.5*g and b>g*1.1 and b<r: c+=1
        print(n,side,c)
