# python3 ark1.py <runda>: ark1.png (wizja | main | po)
import sys; NR=sys.argv[1]
S='/tmp/claude-0/s/999399459739/scratchpad/'; P3=S+'pm/p3b3/'
sys.argv=['x','r5/po']
exec(open(S+'pm/p3b2/ark.py').read().split('full=(0,0')[0])
P=P3; full=(0,0,1280,720); A=P3+'przed/'; B=P3+f'r{NR}/'
v=lambda n,b=full:('wizja',W+n+'.png',b)
m=lambda n,f,b=full:('main: '+n,f,b)
p=lambda f,b=full:('po',f,b)
sheet([
 [v('mega'),m('deptak na wschód',A+'mega-22.png'),p(B+'mega-22.png')],
 [v('mega',(520,400,900,614)),m('zbliżenie na kurtyny',A+'mega-22.png',(500,380,880,594)),p(B+'mega-22.png',(500,380,880,594))],
 [v('zdobienia'),m('klinika',A+'zdobienia-22.png'),p(B+'zdobienia-22.png')],
 [v('prog'),m('Neon Koi z progu',A+'prog-22.png'),p(B+'prog-22.png')],
 [v('dachy'),m('dachy',A+'dachy-22.png'),p(B+'dachy-22.png')],
 [v('zdobienia',(420,0,900,270)),m('lampion z 3 m',A+'bliski-22.png'),p(B+'bliski-22.png')],
 [('',None,None),m('z dachu na ulicę',A+'dachul-22.png'),p(B+'dachul-22.png')],
 [('',None,None),m('dzień, 13:00',P3+'dzprzed/mega-13.png'),p(P3+f'dz{NR}/mega-13.png')],
 [('',None,None),m('telefon',P3+'telprzed/mega-22.png'),p(P3+f'tel{NR}/mega-22.png')],
],'ark2.png')
