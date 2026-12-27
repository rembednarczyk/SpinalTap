from PIL import Image
im=Image.new('RGB',(212*9,320*4))
c=[('09-0',20),('09-0',45),('09-0',60),('09-0',100),('08-0',60),('08-0',100),('05-0',30),('05-0',49),('05-0',80)]
for i,(s,k) in enumerate(c):
  for w in (0,1):
    for j,b in enumerate(('klatki','klatki2')): im.paste(Image.open(f'{b}/{s[:3]}{w}/{k:04d}.jpg').resize((212,320)),(i*212,(j+2*w)*320))
im.save('p1.png')
