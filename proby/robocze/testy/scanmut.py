import sys
E='packages/engine/src/renderer/'
P=[(E+'mapcity/canyon-plan.ts','const CABLE_CLEARANCE = 3.5;','const CABLE_CLEARANCE = 1;'),
(E+'mapcity/ground-plan.ts','return (cutAt(h, p.x, p.z) ? surface(p.x, p.z) : drapeY(corners(surface), p.x, p.z)) + lift;','return (cutAt(h, p.x, p.z) ? surface(p.x, p.z) : drapeY(corners(surface), p.x, p.z)) + lift * 1.2;'),
(E+'faction-colors.ts','["#ff3030", "#45e8ff"]','["#000001", "#000002"]'),
(E+'mapcity/facade-frame.ts','{ out: 0.42, bottom: f.eave - 0.3, top: f.eave }','{ out: 0.9, bottom: f.eave - 0.3, top: f.eave }')]
for p,a,b in P:
  if sys.argv[1]=='off': a,b=b,a
  s=open(p).read(); assert s.count(a)==1,(p,s.count(a)); open(p,'w').write(s.replace(a,b))
