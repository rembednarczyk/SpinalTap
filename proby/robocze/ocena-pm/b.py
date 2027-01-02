exec(open('a.py').read().split("H='telefon")[0])
import glob
L='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/low/'
T=P+'twarz/'
for g in (L,T):
    F.update({os.path.basename(x):x for x in glob.glob(g+'*.png')})
H='telefon-high-';O='telefon-low-'
sh([(H+'twarz',(1480,100,420,300)),(H+'twarz',(960,400,420,340)),(H+'twarz',(1108,440,130,110)),(O+'deptak',(1500,300,700,420)),(O+'deptak',(250,300,600,400)),(O+'twarz',(960,400,420,340))],'s3.png')
