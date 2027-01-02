"""Budowa ciała od stanu sprzed `made` (bez ubrań i pliku): stan.pkl i cialo.pkl jak w szybki.py."""
import sys,pickle,time;sys.path.insert(0,'.')
from lib import *
import krzywa,wholebody,colours
t=time.time();d,field,base=pickle.load(open('r4/made.pkl','rb'));f=object.__new__(model.Figure);f.__dict__=d
real=wholebody.painted
def keep(figure,*a):
    pickle.dump((figure.__dict__,a),open('stan.pkl','wb'));return real(figure,*a)
wholebody.painted=keep
b=wholebody.made(f,field,base);colours.filmed([b[0]]);pickle.dump(b,open('cialo.pkl','wb'));print('czas',time.time()-t)
