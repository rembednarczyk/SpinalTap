from PIL import Image
a=Image.open("pm/kabury/r2-ark.png").convert("RGB"); print(a.size)
c=[a.crop((800,1239,1600,1451)).resize((1600,424),Image.LANCZOS),a.crop((800,969,1600,1120)).resize((1600,302),Image.LANCZOS)]
o=Image.new("RGB",(1600,730)); o.paste(c[0],(0,0)); o.paste(c[1],(0,427)); o.save("v-e14i2-crop.png")
