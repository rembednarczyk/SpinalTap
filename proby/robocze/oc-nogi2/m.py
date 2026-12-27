from PIL import Image,ImageDraw
R=Image.new('RGB',(1950,1090))
for i,k in enumerate((85,86,87,88,91,96)):
    im=Image.open(f'kl/palka-seki-bok-{k:04d}.png').convert('RGB').crop((20,70,780,610)).resize((640,455));ImageDraw.Draw(im).text((5,3),str(k),fill='yellow');R.paste(im,(i%3*645,i//3*460))
R.crop((0,0,1935,920)).save('hit.png')
