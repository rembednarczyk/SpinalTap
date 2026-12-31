from k import *
def c(n,x0,y0,x1,y1,s,wiz=0):
    i=(v if wiz else g)(n).crop((x0,y0,x1,y1));return i.resize((i.width*s,i.height*s),Image.NEAREST)
row([c('tel-zdobienia',430,570,500,660,8),c('dzien-zdobienia',430,570,500,660,8),c('dzien-ulica',95,430,165,520,8),c('klinika',150,560,260,640,8)],'f1.png',720)
# okna obok siebie
row([c('zdobienia',740,150,1000,440,3,1),c('zdobienia',760,140,960,460,3)],'f2.png',900)
row([c('zdobienia',860,300,940,405,8,1),c('klinika',865,190,970,325,6),c('zdobienia',840,330,920,440,7)],'f3.png',800)
# siec: neon koi szyld
col([c('prog',560,430,800,500,5,1),c('koi',540,320,850,400,4),c('ulica-wsch',960,200,1200,310,5)],'f4.png',1240)
# mega prawa strona
row([c('mega',820,150,1280,640,2,1),c('mega',820,150,1280,640,2)],'f5.png',980)
row([c('prog',60,240,360,600,3,1),c('prog',60,240,360,600,3)],'f6.png',1000)
row([c('mega',560,380,860,610,3,1),c('mega',560,380,860,610,3)],'f7.png',690)
row([c('ulica-wsch',240,180,460,480,4),c('mega',90,120,310,420,4,1),c('ulica-zach',820,100,1040,400,4)],'f8.png',900)
