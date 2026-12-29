from PIL import Image, ImageChops, ImageStat
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3b/ci3/'
R={'jarzmo':(470,190,810,480),'warsztat':(280,530,460,640),'nawis-front':(0,560,340,720),'wieze':(800,0,1280,240)}
for n,b in R.items():
  for d in('przed','po'):
    f=[Image.open(P+f'{d}/ruch-{i}.png').convert('L').crop(b) for i in range(4)]
    print(n,d,[round(ImageStat.Stat(ImageChops.difference(f[i],f[i+1])).mean[0],2) for i in range(3)], 'std',round(ImageStat.Stat(f[0]).stddev[0],1))
a,b=[Image.open(P+f'{d}/full-polnoc.png').convert('RGB') for d in('przed','po')]
df=ImageChops.difference(a,b); print('full-polnoc',df.getbbox(),ImageStat.Stat(df).mean)
