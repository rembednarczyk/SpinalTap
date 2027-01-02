from PIL import Image
w=Image.new("RGB",(1750,1050))
for j,d in enumerate(["przed","po","po2"]):
    g=lambda n,b:Image.open(f"{d}/{n}.png").convert("RGB").crop(b).resize((350,350),0)
    for i,(n,b) in enumerate([("high-slonce-A-kaito-p-20",(270,380,490,600)),("high-slonce-A-kaito-p-20",(270,500,490,720)),("high-slonce-A-kaito-l-20",(240,240,440,440)),("high-slonce-D-rzad-50",(230,440,350,560)),("high-slonce-A-ume-p-20",(250,350,470,570))]): w.paste(g(n,b),(350*i,350*j))
w.save("c8.png")
