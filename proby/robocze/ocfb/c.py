exec(open(__file__.replace('c.py','b.py')).read().split('def L(p)')[0])
A=[P+'mega.png',P+'w-mega.png',P+'w-mega-full.png',W+'mega.png']
cr([P+'mega.png'],(500,430,820,610),'z1.png',1,w=800)
def ms(items,out,w=800,h=450,cols=2):
    c=Image.new('RGB',(w*cols,h*((len(items)+cols-1)//cols)))
    for i,(p,x,y,s) in enumerate(items):
        m=Image.open(p).convert('RGB').crop((x,y,x+int(w/s),y+int(h/s))).resize((w,h),Image.LANCZOS);c.paste(m,(i%cols*w,i//cols*h))
    c.save(O+out)
ms([(P+'mega.png',480,440,2.5),(P+'w-mega-full.png',560,300,2.5),(P+'ulica-wsch.png',360,420,2),(P+'ulica-zach.png',640,420,2),(P+'ulica-wsch.png',200,495,2),(P+'w-pas.png',500,495,2),(P+'koi.png',500,495,2),(P+'grodzka.png',100,495,2)],'z2.png')
