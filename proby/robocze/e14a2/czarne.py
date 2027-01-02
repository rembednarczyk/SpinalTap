"""Próba przyczyny czarnych okruchów na palcach: te same siatki z gładszymi normalnymi paznokci i palców."""
from lib import *
import plik
from scipy.spatial import cKDTree
b=pickle.load(open('cialo.pkl','rb'));q=b[0];m=(q.p[:,1]<.06)&(q.p[:,2]<-.08)|(abs(q.p[:,0])>.62)
t=cKDTree(q.p);n=q.n/np.linalg.norm(q.n,axis=1)[:,None]
for i in np.flatnonzero(m): q.n[i]=n[t.query_ball_point(q.p[i],.007)].sum(0)
plik.strona('przed.vrm','/root/wzor-seki/e14a2/pod-norm.vrm',b)
