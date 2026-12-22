from PIL import Image
import sys
W=Image.new('RGB',(2100,840))
for r,m in enumerate(('ok_doc_latad','ok_lata')):
    i=Image.open(f'gra/wyniki/{m}/fr.png')
    for k in range(5): W.paste(i.crop((110+k*420,110,320+k*420,320)).resize((420,420),0),(k*420,r*420))
W.save('_t/x.png')
