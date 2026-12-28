import sys; from PIL import Image
L=sys.argv[2:]; n=len(L); kol=int(sys.argv[1]); a=[Image.open(f'k/{f}.png').convert('RGB') for f in L]; w,h=a[0].size; W=2560//kol; H=h*W//w
o=Image.new('RGB',(W*kol,H*((n+kol-1)//kol)))
for i,x in enumerate(a): o.paste(x.resize((W,H)),(W*(i%kol),H*(i//kol)))
o.save('g/t.jpg',quality=92)
