from PIL import Image, ImageDraw
import os
S='/tmp/claude-0/s/999399459739/scratchpad/rece5/'
n=len(os.listdir(S+'klatki-nowa/ranna-bieg-bok')); idx=[0,int(n*.3),int(n*.6)]
W,H=300,404
im=Image.new('RGB',(W*9,(H+22)*3),'white'); d=ImageDraw.Draw(im)
for r,(v,t) in enumerate([('main','main'),('przed','przed poprawka (a721d588d)'),('nowa','po')]):
  for c,s in enumerate(['przod','bok','tyl']):
    fs=sorted(os.listdir(S+f'klatki-{v}/ranna-bieg-{s}'))
    for k,i in enumerate(idx):
      x=(c*3+k)*W; y=r*(H+22); im.paste(Image.open(S+f'klatki-{v}/ranna-bieg-{s}/{fs[i]}').convert('RGB').resize((W,H)),(x,y+22)); d.text((x+4,y+5),f'{t}: {s}, klatka {i}, 2,97 m/s',fill='black')
im.save('/tmp/claude-0/s/999399459739/scratchpad/pm/rece2/ranna-bieg.png'); print(im.size,n)
