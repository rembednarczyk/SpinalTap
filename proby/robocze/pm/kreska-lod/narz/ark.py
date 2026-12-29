import numpy as np
from PIL import Image, ImageDraw
K='/tmp/claude-0/s/999399459739/scratchpad/pm/kreska-lod/'
w,h,z=130,58,4; rows=[]
ar=Image.new('RGB',(3*w*z+20,4*(h*z+22)*1),'white'); dr=ImageDraw.Draw(ar); y=0
for n in ['rynek','krakowskie','zdobienia','mega']:
    a,b=[np.asarray(Image.open(f'{K}zrzut/{n}-{k}.png').convert('RGB')).astype(int) for k in 'AB']
    d=np.abs(a-b).max(2); m=(d>0).astype(int); s=np.pad(m.cumsum(0).cumsum(1),((1,0),(1,0)))
    q=s[h:,w:]-s[:-h,w:]-s[h:,:-w]+s[:-h,:-w]; i,j=np.unravel_index(q.argmax(),q.shape)
    dr.text((4,y+4),f'{n} ({j},{i}): dzis | po | roznica x4;  zmienione w calym kadrze {100*m.mean():.2f} %, w tym wycinku {100*q.max()/w/h:.1f} %',fill='black')
    for k,im in enumerate([a,b,np.clip(np.abs(a-b)*4,0,255)]): ar.paste(Image.fromarray(im[i:i+h,j:j+w].astype('uint8')).resize((w*z,h*z),0),(k*(w*z+10),y+20))
    y+=h*z+22
ar.save(K+'ark.png'); print(ar.size)
