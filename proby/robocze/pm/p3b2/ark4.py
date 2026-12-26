# python3 ark4.py: ark4.png i kurtyny4.png (wzór | runda 3 | po)
S='/tmp/claude-0/s/999399459739/scratchpad/'; P=S+'pm/p3b2/'
src=open(P+'ark.py').read().split('full=(0,0')[0].replace("R=P+sys.argv[1]+'/'","R=P+'po4/'"); exec(src)
Z=P+'po/'; O=S+'oc/po/'; V=S+'oc/w/'
full=(0,0,1280,720)
sheet([
 [('wzór: Neon Koi z ulicy',W+'prog.png',(60,0,1180,430)),('runda 3',Z+'prog-22.png',(0,0,1120,430)),('po',R+'prog-22.png',(0,0,1120,430))],
 [('wzór: dachy z bliska',W+'prog.png',(420,40,840,276)),('runda 3: Koi w górę',Z+'gora-22.png',(0,0,940,528)),('po',R+'gora-22.png',(0,0,940,528))],
 [('wzór: okna i balkony',W+'prog.png',(720,60,1150,302)),('runda 3: strona kliniki z dachu',Z+'polnoc-dach-22.png',(150,60,1280,695)),('po',R+'polnoc-dach-22.png',(150,60,1280,695))],
 [('wzór: ogrody na dachach',W+'dachy.png',(560,440,1040,710)),('runda 3: Koi i kapsuły z dachu',Z+'dach-22.png',(150,60,930,498)),('po',R+'dach-22.png',(150,60,930,498))],
 [('wzór: oranżerie z dachu naprzeciw',V+'polnocdach.png',(60,120,980,440)),('runda 3: klinika z 9 m',O+'klin-22.png',(300,0,1180,500)),('po',R+'klin-22.png',(300,0,1180,500))],
 [('',None,None),('runda 3: klinika z 9 m, dzień',O+'klin-13.png',(300,0,1180,500)),('po',P+'dz4/klin-13.png',(300,0,1180,500))],
],'ark4.png')
sheet([
 [('wzór: deptak na wschód',W+'mega.png',full),('runda 3',Z+'mega-22.png',full),('po',R+'mega-22.png',full)],
 [('wzór, zbliżenie',W+'mega.png',(520,400,900,614)),('runda 3, zbliżenie',Z+'mega-22.png',(500,380,880,594)),('po, zbliżenie',R+'mega-22.png',(500,380,880,594))],
 [('wzór: 20 m od zachodu',V+'kurt20.png',(200,200,1100,706)),('runda 3: 20 m od zachodu',O+'kurt20-22.png',(330,240,970,600)),('po',R+'kurt20-22.png',(330,240,970,600))],
 [('',None,None),('runda 3: 50 m od zachodu',O+'kurt50-22.png',(300,200,1000,594)),('po',R+'kurt50-22.png',(300,200,1000,594))],
 [('',None,None),('runda 3: rząd zachodni od Złotego Cyrulu',O+'nawis-22.png',(0,270,500,551)),('po',R+'nawis-22.png',(0,270,500,551))],
],'kurtyny4.png')
