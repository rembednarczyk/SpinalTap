from PIL import Image
S='/tmp/claude-0/s/999399459739/scratchpad/'
A=S+'pm/fszyldy/ark2-po/';W=S+'wizja/shots/pelna-moc-'
# boxes in 1280x720
L=[(W+'mega.png',(860,180,1280,416)),(A+'mega.png',(860,180,1280,416)),
(W+'mega.png',(520,380,940,616)),(A+'mega.png',(520,380,940,616)),
(W+'zdobienia.png',(200,320,620,556)),(A+'zdobienia.png',(240,320,660,556)),
(A+'koi.png',(380,240,800,476)),(A+'tel-mega.png',(520,380,940,616))]
o=Image.new('RGB',(1600,4*450))
for k,(p,b) in enumerate(L): o.paste(Image.open(p).convert('RGB').crop(b).resize((800,450),Image.LANCZOS),(k%2*800,k//2*450))
o.save('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/oc/z.png')
