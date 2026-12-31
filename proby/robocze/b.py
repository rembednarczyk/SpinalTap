from k import *
def c(n,x0,y0,x1,y1,s,wiz=0):
    i=(v if wiz else g)(n).crop((x0,y0,x1,y1));return i.resize((i.width*s,i.height*s),Image.NEAREST)
# czerwony ksztalt
row([c('zdobienia',420,540,520,690,5),c('ulica-wsch',90,440,190,590,5),c('ruch-ulica-0',90,440,190,590,5)],'e1.png')
# kropki
col([c('koi',200,630,430,720,5),row and c('ruch-ulica-1',940,560,1170,650,5),c('ruch-ulica-2',940,560,1170,650,5)],'e2.png')
# deszcz, wieze
col([c('dachy',30,20,430,140,3),c('dachy',0,440,400,560,3),c('dachy',460,440,860,560,3)],'e3.png')
# plotek, KA/JA
row([c('ulica-wsch',0,340,260,600,3),c('klinika',330,380,430,460,8),c('portal',150,120,220,220,7)],'e4.png',780)
row([c('portal',470,480,560,720,3),c('portal',770,480,860,720,3),c('zdobienia',540,140,620,350,3),c('mega',1090,230,1280,700,2),c('ulica-zach',1180,270,1280,560,3)],'e5.png',900)
