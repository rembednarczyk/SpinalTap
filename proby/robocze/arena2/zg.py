import json,base64,io
from PIL import Image,ImageDraw,ImageFont
L=lambda f:[[Image.open(io.BytesIO(base64.b64decode(x.split(",")[1]))).convert("RGB") for x in r] for r in json.load(open(f))]
a,g=L("zg-arena.json"),L("zg-gra.json")
names=["1,35 s bieg","1,45 s stop","1,60 s stop","2,30 s stop"]
f=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",17)
w,h=300,440
o=Image.new("RGB",(8*(w+4)+20,2*(h+4)+30),(17,17,17)); d=ImageDraw.Draw(o)
for i in range(4):
  for j,(src,n) in enumerate(((a,"ARENA"),(g,"GRA"))):
    x=i*2*(w+4)+j*(w+4)+i*6
    d.text((x+4,5),f"{n}  {names[i]}",font=f,fill="white")
    for v in range(2):
      o.paste(src[i][v].crop((90,20,390,460)),(x,30+v*(h+4)))
o.save("zgodnosc.png"); print(o.size)
