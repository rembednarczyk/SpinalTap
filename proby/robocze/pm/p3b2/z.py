import sys
from PIL import Image
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/'
o=Image.new('RGB',(1800,1520))
for i,n in enumerate(sys.argv[2:]):
    a=Image.open(P+n).convert('RGB').resize((900,506)); o.paste(a,((i%2)*900,(i//2)*506))
o.save(P+sys.argv[1])
