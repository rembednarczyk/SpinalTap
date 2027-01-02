# miara.py <przed> <przed-bez> <po> <po-bez>: poświata na postaci i obok niej. Postać = piksele, z których zmiana zabrała poświatę, w ich obwiedni; obok = dalej niż 20 px od nich
import sys; import numpy as np; from PIL import Image; from scipy.ndimage import binary_dilation, binary_erosion, binary_opening
L=lambda p:np.asarray(Image.open(p).convert('RGB')).astype(int)
a,ab,p,pb=map(L,sys.argv[1:5]); ga,gp=a-ab,p-pb
fig=binary_opening((ga.max(2)>12)&(gp.max(2)<=ga.max(2)//4),iterations=2)
wn=binary_erosion(fig,iterations=3); z=binary_dilation(fig,iterations=20)
print('postać px',int(wn.sum()),'wzrost przed: maks',ga[wn].max() if wn.any() else '-','śr',ga[wn].mean().round(1) if wn.any() else '-','| po: maks',gp[wn].max() if wn.any() else '-','śr',gp[wn].mean().round(2) if wn.any() else '-')
d=abs(ga-gp).max(2)[~z]; same=abs(a-p).max(2)[~z]
print('obok (>20 px): różnica poświaty >2/255 w',int((d>2).sum()),'z',d.size,'px; 99,9 centyl',np.percentile(d,99.9))
