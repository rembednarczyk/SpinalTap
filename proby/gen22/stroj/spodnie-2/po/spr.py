from krawiec import *
v=V(H+'ok.vrm');J=v.J;N=J['nodes'];S=J['extensions']['VRM']['secondaryAnimation'];print({N[b]['name'] for g in S['boneGroups'] for b in g['bones'] if 'Hair' not in N[b]['name']},[N[c]['name'] for n in N if n.get('name')=='J_Bip_L_UpperLeg' for c in n['children']])
