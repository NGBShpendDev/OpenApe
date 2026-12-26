"""Blender 5.3, from repository root: blender -b --factory-startup -P blender/drift/build.py
Hand-built, metre-scale modules. +Z faces the player, Y up before export.
Hard edges, painted vertex albedo and baked gradients avoid an atlas per district.
"""
import bpy, math, random
from pathlib import Path
from mathutils import Vector as V
from math import sin, cos, pi, tau
bpy.ops.wm.read_factory_settings(use_empty=True)
out=Path('art/wilds').absolute()
out.mkdir(parents=True,exist_ok=True)
rng=random.Random(729)
gold='eaba62'; dark='403544'; oak='925036'; brass='a86837'; linen='fff1bd'; slate='4e596d'; rock='94858a'; jade='478779'
verts=[]; faces=[]; cols=[]
def point(p,c,b=1):
 x,y,z=p
 verts.append((x,-z,y))
 cols.append(tuple(min(1,(int(c[j:j+2],16)/255)**2.2*b) for j in (0,2,4))+(1,))
 return len(verts)-1
def join(a,b):
 for i in range(len(a)):faces.append([a[i-1],a[i],b[i],b[i-1]])
def rod(a,b,w,c,r=None,n=7,noise=0,ratio=1):
 a,b=V(a),V(b); d=(b-a).normalized()
 u=d.cross(V((0,0,1)) if abs(d.z)<.91 else V((0,1,0))).normalized()
 v=d.cross(u)*ratio
 rings=[]
 for j,(p,s) in enumerate(((a,w),(b,w if r is None else max(.001,r)))):
  rings.append([point(p+(u*cos(t)+v*sin(t))*s*(1+rng.uniform(-noise,noise)),c,(.69+.37*j)*rng.uniform(.89,1.1)) for t in [tau*k/n for k in range(n)]])
 faces.extend([rings[0][::-1],rings[1]]);join(*rings)
def box(x,y,z,w,h,d,c,a=0):
 rings=[]
 for j in [-1,1]:
  rings.append([point((x+(u*w*cos(a)+v*d*sin(a))*.5,y+j*h*.5,z+(v*d*cos(a)-u*w*sin(a))*.5),c,1+.16*j) for u,v in [(1,1),(1,-1),(-1,-1),(-1,1)]])
 join(*rings);faces.extend([rings[0][::-1],rings[1]])
def pillar(x,y,z,h,r,c,s=None,n=10,**kw):rod((x,y,z),(x,y+h,z),r,c,s,n,**kw)
def circ(y,r,w,c,z=0,n=22,start=0,end=tau,x=0):
 def at(t):return x+r*cos(t),y+r*sin(t),z
 for i in range(n):rod(at(start+i*(end-start)/n),at(start+(i+1)*(end-start)/n),w,c,n=5)
def emit(name):
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata(verts,[],faces);mesh.update()
 assert not mesh.validate(),name
 color=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
 color.data.foreach_set('color',[v for rgba in cols for v in rgba])
 obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
 verts.clear();faces.clear();cols.clear()
def export(name):
 bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_yup=True,export_animations=False)
 for o in list(bpy.context.scene.objects):bpy.data.objects.remove(o,do_unlink=True)
def lantern(x,y,z):
 for h,r,c,s in [(0,.16,gold,.11),(.08,.1,'ffda72',.14),(.34,.19,brass,.11)]:
  pillar(x,y+h,z,.26 if h==.08 else .08,r,c,s,6)
def bark(x,y,z,h):
 pillar(x,y,z,h,.19,oak,.14,7)
 for j in [.18,h-.3,h-.16]:pillar(x,y+j,z,.09,.207,gold,n=7)
# Skerry trees and understory. Separate high-contrast crowns for each horizon.
for kind,leaf,tip in [('Cedar','544879','ab8ac8'),('Fir','3a7780','dcf9ff'),('Fan','22827d','77d9ad'),('Palm','758644','c7ce65'),('Cap','963e52','ffb360'),('Thorn','8d3e32','ec7726'),('Elm','548535','bed76e')]:
 pillar(0,-.54,0,4.4,.49,oak,.19,8,noise=.14)
 for j in range(6):
  a=j*2.4;x,z=cos(a),sin(a)
  rod((x*.89,-.07,z*.89),(0,1,0),.14,oak,.29,5)
  y=2.35+j*.36
  end=V((x*1.55,y+1.3,z*1.55))
  if kind=='Fir':
   pillar(0,y-1,0,2.8,2.15-.25*j,leaf,.07,9,noise=.13)
   pillar(0,y-.72,0,2.66,2-.25*j,tip,.06,9,noise=.12)
  elif kind in ('Palm','Fan'):
   for k in (0,1):
    p=V((0,3.7,0));q=V((2.1*cos(a+k*.5),4.6+k*.5,2.1*sin(a+k*.5)))
    rod(p,q,.05,leaf,.63,4,ratio=.34);rod(q,q*1.57-V((0,3.9,0)),.63,tip,.018,4,ratio=.34)
  else:
   rod((0,y-.94,0),end,.21,oak,.075,6)
   if kind=='Thorn':
    rod(end,end+V((.32*x,1.45,.32*z)),.14,dark,.01,6)
    rod(end,end+V((-.42*x,.55,.3)),.1,tip,.01,5)
   elif kind=='Cap':
    pillar(*end,.25,1.21,linen,.94,9);pillar(*end,.86,1.29,leaf,.47,9,noise=.09)
    pillar(end.x,end.y+.84,end.z,.17,.53,tip,.18,7)
    for k in range(5):
     a=k*2.41;pillar(end.x+.68*cos(a),end.y+.44,end.z+.68*sin(a),.25,.21,linen,.07,5)
   else:
    pillar(*end,1.12,1.58,leaf,1.26,8,noise=.3)
    pillar(end.x,end.y+.82,end.z,.9,1.53,tip,.48,8,noise=.22)
    for k in range(8):
     b=k*2.4;xx,zz=end.x+1.22*cos(b),end.z+1.22*sin(b)
     pillar(xx,end.y+rng.uniform(-.38,.51),zz,.83,.67,leaf if k%2 else tip,.29,5,noise=.41)
     if k%3==0:rod((xx,end.y+.41,zz),(xx+.22,end.y-rng.uniform(.45,1.71),zz),.09,leaf,.016,4)
 emit(kind)
for kind in ('Drift','Glass','Basalt','Reef','Posy','Rush'):
 for j in range(8):
  a=j*2.4;x,z=cos(a),sin(a);h=rng.uniform(.45,1.6)
  if kind=='Drift':pillar(x,-.35,z,.62*h,.68,rock,.34,6,noise=.35)
  if kind=='Basalt':pillar(x,-1,z,3*h,.66,slate,.62,6)
  if kind=='Glass':rod((x*.4,-.21,z*.4),(x,h*2,z),.46,'a4e0ff',.02,5)
  if kind=='Reef':
   for k in (-1,1):
    rod((x*.4,h*.45,z*.4),(x+k*.25,h,z-k*.34),.105,'ff9982',.052,5)
   rod((x*.4,-.18,z*.4),(x*.4,h*.52,z*.4),.13,'df7057',.094,6)
  if kind in ('Posy','Rush'):
   rod((x*.6,-.09,z*.6),(x,h*.42,z),.115,'88b64c',.01,4,ratio=.24)
   if kind=='Posy':pillar(x,h*.42,z,.12,.04,linen if j%2 else 'ff9281',.14,5)
 emit(kind)
# Three carved seals, a common in-world language of ring, fork and peak.
for i in range(3):
 pillar(0,-.5,0,.83,1.26,slate,1,8)
 pillar(0,.33,0,.12,1,gold,.92,8)
 pillar(0,.45,0,1,.93,rock,.69,8)
 pillar(0,1.45,0,.18,.81,gold,.72,8)
 if i==0:circ(2.51,.82,.13,gold,n=16)
 if i==1:
  for x in [-.69,0,.69]:rod((x*.58,1.5,0),(x,3.26-abs(x)*.5,0),.162,gold,.08)
 if i==2:
  for x in [-1,1]:rod((x,1.6,0),(0,3.39,0),.14,gold)
 emit('Seal'+str(i))
for j in range(7):box(0,.1+j*.14,0,1.61,.135,.92,oak if j<5 else brass)
for x in [-.58,.58]:box(x,.55,0,.12,1,.98,gold)
box(0,.68,.51,.25,.29,.12,gold)
emit('Coffer')
# Portico, open on three sides. Roof tiles, counter, stools, stock and a back hearth.
for x in [-3,3]:
 for z in [-2.6,2.6]:bark(x,-.46,z,4.25)
for j in range(10):
 box(0,.15+j*.32,-2.63,6,.3,.21,oak)
for j in range(13):box(-3+j*.5,3.41,0,.28,.26,6.3,dark)
for k in range(6):
 box(0,3.63+k*.23,0,7.72-.9*k,.25,6.78-.78*k,jade if k%2 else '326166')
box(0,5,0,3.52,.16,2.49,gold)
for x in [-3,3]:
 for z in [-2.6,2.6]:lantern(x,2.56,z+.23)
for x in [-2.2,-1.1,.1]:
 pillar(x,-.1,1.1,.59,.14,oak)
 pillar(x,.49,1.1,.13,.36,brass)
 box(x,.45,0,.19,1.15,.63,oak)
 pillar(x,1.14,0,.2,.09,linen)
box(-1,1,0,3.61,.2,.87,oak)
for j in range(5):
 x=(j%3)-2.2;z=-1.18-.85*(j//3)
 pillar(x,-.24,z,1.45,.48,oak)
 for y in [.2,1]:pillar(x,y,z,.084,.49,dark)
for j in range(4):box(2,.3*j,-2,1.54,.29,1.04,rock)
pillar(2,1,-2,.6,.34,'ffae32',.05,7)
for s in [-1,1]:
 for t in [-1,1]:
  rod((s*3,2.19,t*2.6),(s*1.84,3.4,t*2.6),.132,brass,.19)
  rod((s*3,2.19,t*2.6),(s*3,3.4,t*1.59),.13,oak)
 for j in range(17):
  x=-3.6+j*.45
  pillar(x,3.03,s*3.24,.47,.09,gold if j%4==0 else jade,.21,5)
 for j in range(6):
  x=-2+j*.72
  box(x,2.25,-2.32,.56,.06,.5,brass)
  pillar(x,2.28,-2.32,.31,.1,jade,.13)
  pillar(x,2.59,-2.32,.08,.054,linen)
box(2.17,3.65,-1.7,.96,3.26,.91,slate)
box(2.17,5.29,-1.7,1.13,.24,1.1,brass)
emit('Inn')
for x in [-1.76,1.76]:
 for z in [-1.12,1.12]:bark(x,-.35,z,3.05)
for i in range(11):
 x=(i-5)*.38;c=linen if i%2 else 'b74331'
 box(x,2.85,0,.39,.18,3.21,c);pillar(x,2.51,1.52,.29,.11,c,.22,6)
for j in range(3):
 x=(j-1)*1.12;box(x,.52,.42,1.08,1.11,1,oak)
 for k in range(9):pillar(x+.29*(k%3-1),1.05,.42+.29*(k//3-1),.28,.142,['e15538','95cc44','ffc349'][j],.106,6)
emit('Market')
for x in [-.83,.83]:
 for z in [-.78,.78]:
  rod((x-.12,.51,z),(x+.12,.51,z),.49,dark,n=12)
  rod((x-.15,.51,z),(x+.15,.51,z),.28,brass,n=8)
  bark(x,.79,z,1.38)
for j in range(4):box(0,.81+j*.15,0,1.74,.144,2.4,oak)
for j in range(7):box(0,2.16,-1.23+j*.41,2.1,.17,.41,linen if j%2 else jade)
lantern(.86,1.45,1.05)
emit('Wagon')
for x in [-1,1]:bark(x,-.44,0,4)
rod((-1.36,3.44,0),(1.36,3.44,0),.09,brass)
for j in range(8):box(0,3.17-j*.22,0,1.5-.12*j,.23,.077,linen if j in (0,2,7) else jade)
for x in [-1,1]:lantern(x,2.2,.24)
emit('Pennant')
for j in range(6):box((j%2-.5)*.95,-.04,j//2-.98,.89,.18,.92,rock if j%3 else 'ba997b',rng.uniform(-.1,.1))
emit('Pave')
for j in range(6):box(0,.62+j*.12,0,1.44+.19*j,.13,4+.44*j,oak)
pillar(0,.62,0,6,.12,brass,.08)
for j in range(10):box(.18+j*.119,2.05+j*.38,0,2.69-j*.23,.39,.082,linen if j%4 else jade)
emit('Skiff')
# Freight convoy, island smithy and mooring pier.
for k in [-1,1]:
 for j in range(2):
  z=.64-j*1.32
  rod((k*.24,.11,z),(k*.29,1.03,z),.066,rock,.14,6)
  pillar(k*.24,0,z,.14,.097,dark)
 rod((0,1.82,.91),(k*.37,2.53,1.06),.084,gold,.035)
 rod((k*.18,2.16,.98),(k*.57,2.44,.91),.058,gold,.02)
 rod((0,1.88,1.02),(k*.35,2.05,1.06),.085,linen,.028)
 pillar(k*.131,1.89,1.2,.064,.045,dark)
rod((0,1,-.88),(0,1.19,.74),.29,'cfa567',.37,9)
rod((0,1.15,.62),(0,1.89,1),.28,linen,.18,8)
rod((0,1.86,.92),(0,1.73,1.45),.21,'ebc594',.1,7)
emit('Hind')
for k in [-1,1]:
 rod((k*.15,.06,0),(k*.14,.81,0),.12,dark)
 rod((k*.28,1.29,0),(k*.42,1,.3),.13,oak,.094)
 pillar(k*.104,1.65,.19,.051,.036,dark)
pillar(0,.67,0,.75,.44,jade,.29,9)
pillar(0,1.39,0,.46,.19,'b57a52',.24)
pillar(0,1.79,0,.07,.44,gold)
pillar(0,1.86,0,.28,.3,brass,.048)
emit('Peddler')
for j in range(16):box(0,.51,.48*j,3,.21,.45,oak if j%3 else brass)
for k in [-1,1]:
 for j in range(3):
  bark(k*1.53,-2,3.56*j,3.3)
  if j!=1:lantern(k*1.53,1.31,3.56*j)
emit('Pier')
for j in range(6):box(0,.18*j,0,1.24,.17,1.22,rock if j%2 else slate)
pillar(0,1,0,.2,.47,dark)
box(0,1.23,0,1.54,.27,.54,slate)
rod((.51,1.21,0),(1.29,1.24,0),.28,slate,.06)
box(0,1.39,0,.69,.09,.17,'ff8c29')
rod((-.55,1.37,0),(-.55,1.66,.87),.059,brass)
box(-.55,1.52,0,.24,.24,.46,dark)
emit('Anvil')
# Horizon meshes share the same pivots, painted palette and canopy extent.
for kind,c in [('Cedar','82669f'),('Elm','76a946'),('Cap','bd6145'),('Fir','aed4d9'),('Palm','bbbe5e'),('Fan','48a87e'),('Thorn','904f3e')]:
 pillar(0,-.55,0,4.6,.44,oak,.19,5)
 if kind=='Fir':
  for j in range(3):pillar(0,1.4+j,0,3.74,2-.34*j,c,.04,6)
 else:
  for j in range(5):
   a=2.4*j;x,z=1.46*cos(a),1.46*sin(a)
   h=3.56+.33*j
   rod((0,h-2.1,0),(x,h+.42,z),.19,oak,.08,4)
   if kind=='Thorn':rod((x,h,z),(x*1.25,h+1.5,z),.19,dark,.014,4)
   else:pillar(x,h-.21,z,1.24,1.62,c,.46,6)
 emit(kind+'Far')
for kind in ('Drift','Glass','Basalt','Reef'):
 for j in range(3):
  h=1.4-.31*j
  pillar(.79*cos(2.4*j),-.46,.79*sin(2.4*j),h*{'Drift':.82,'Glass':1.83,'Reef':1.27,'Basalt':2.39}[kind],.87,rock if kind!='Reef' else 'e08b78',.04 if kind in ('Reef','Glass') else .63,5)
 emit(kind+'Far')
export('fields')
# Distinct skylines: astrolabe, broken colonnade, shell harp, kiln, mushroom
# belfry, furnace, ribs of a ship, and living antler arch.
for i,name in enumerate(['Astral','Rime','Shell','Sun','Bloom','Forge','Wake','Hart']):
 c=['655186','79b0cf','428986','ba6534','448769','663c46','514564','758c49'][i]
 for j in range(4):pillar(0,j*.37-1,0,.42,4.1-j*.26,slate if j%2 else rock,n=12)
 if i in (0,3,4,5):
  for j in range(8):
   a=j*pi/4;x,z=2.44*cos(a),2.44*sin(a)
   pillar(x,0,z,7,.44,dark if i==5 else rock,.32,7)
   for h in [.55,5.89,6.5]:pillar(x,h,z,.33,.55,gold,n=7)
   lantern(x*1.2,5.09,z*1.2)
  for j in range(5):
   r=4.2-j*.58
   pillar(0,7+j*.55,0,.6,r,gold if j==0 else c,r-.29,12)
  if i==0:
   for r in [2.4,3.6]:circ(13,r,.16,gold)
   for j in range(12):
    a=j*tau/12
    rod((2.36*cos(a),13+2.36*sin(a),0),(4*cos(a),13+4*sin(a),0),.23,brass,.074)
   pillar(0,11.9,0,2.2,1.1,linen,.34,8)
  if i in (3,5):
   for j in range(10):pillar(0,9.63+j*.75,0,.77,2-j*.082,gold if j%4==0 else c,n=8)
   for j in range(6):
    a=j*pi/3;pillar(3*cos(a),6,3*sin(a),4+j%3,.65,slate,.22,6)
  if i==4:
   for j in range(13):
    a=j*2.4;x,z=3*cos(a),3*sin(a);h=10+j%4*1.7
    rod((0,8,0),(x,h,z),.37,c,.23)
    pillar(x,h,z,.31,2.11,linen,1.64,10)
    pillar(x,h+.3,z,1.5,2.33,'cf633b',.44,10,noise=.09)
 else:
  for k in [-1,1]:
   for j in range(5):
    x=k*(2.8+.68*j);z=j*2-4;h=13.5-j*2.2
    if i==1:
     pillar(x,-1,z,h+1,.77,c,.63,8)
     for y in [0,h-.4]:box(x,y,z,1.6,.51,1.58,linen)
     if j<2:box(x,h+.21,z,2.99,.88,2,gold)
    if i==2:
     rod((0,0,0),(x,h,j*.57),.54,linen,.08,8)
     rod((x,h,j*.57),(x*.25,0,-.22),.06,gold)
    if i in (6,7):
     end=(x*.68,h*.68,z)
     rod((x,-1,z),end,.65,rock if i==6 else oak,.44,7)
     rod(end,(x*.13,h,z+.2),.5,linen,.03)
     if i==7:rod(end,(x*1.42,h,z),.41,brass,.06)
  circ(6,2,.17,gold,-3.8)
 # A local crest and a procession of copper inlays around the footing.
 for k in range(24):
  t=k*pi/12
  box(3.45*sin(t),.51,3.45*cos(t),.66,.27,.33,c if k%3 else gold,t)
  if k%3==0:pillar(3.52*sin(t),.61,3.52*cos(t),.46,.14,gold,.01,6)
 if i in (0,3,4,5):
  for j in range(16):
   b=j*pi/8
   pillar(3.73*sin(b),6.74,3.73*cos(b),.42,.11,gold,.29,6)
   rod((2.32*sin(b),5.81,2.32*cos(b)),(3.83*sin(b),7,3.83*cos(b)),.085,brass,.18,5)
 if i==1:
  for k in [-1,1]:
   for j in range(9):pillar(k*(1.69+j*.28),rng.uniform(10,12),-4,2.99,.015,'bce9ff',.16,5)
 if i in (2,6,7):
  for k in [-1,1]:
   rod((k*.3,6.8,-3.8),(k*2,10,-4),.055,gold)
   for j in range(5):lantern(k*(3+j*.69),.22,j*2-4)
 emit(name)
# Arch with real negative space. Bevel the voussoirs at the keystone.
for k in [-1,1]:
 for j in range(6):box(k*3.57,.76*j-.58,0,1.42,.74,2.16,slate if j%3 else rock)
for j in range(17):
 a=j*pi/17;b=(j+.96)*pi/17
 for l,r in [(2.9,4.27),(3,3.22)]:
  rings=[]
  for t in [a,b]:
   rings.append([point((s*cos(t),3.53+s*sin(t),z),gold if l==3 else (rock if j%2 else slate)) for s,z in [(l,1.18),(r,1.18),(r,-1.18),(l,-1.18)]])
  join(*rings);faces.extend([rings[0][::-1],rings[1]])
emit('Arch')
for j in range(8):
 z=j*4.19-14.7
 for k in [-1,1]:
  for m in range(3):
   pillar(k*(11-m*1.35),m*3-2,z,6,3.86,slate if m!=1 else rock,3.46,7,noise=.19)
  for m in range(4):
   x=k*rng.uniform(2.5,8);y=rng.uniform(5,8)
   pillar(x,y,z+rng.uniform(-1,1),10-y,.06,'66acb5',.82,5)
  lantern(k*5,1,z)
  for j in range(4):
   pillar(k*rng.uniform(5.7,6.8),-.41,z+1.16*sin(j),rng.uniform(.84,3.4),.47,'77b7be' if j==1 else rock,.05,6)
 for m in [-1,0,1]:pillar(5*m,9,z,rng.uniform(4,6),4.9,slate,3.72,8,noise=.16)
emit('Grotto')
for j in range(13):
 a=tau*j/13
 pillar(7*cos(a),-rng.uniform(9,11),7*sin(a),8.2,.46,slate,3.5,6,noise=.17)
pillar(0,-14,0,13.31,1.1,slate,13.93,24)
for j in range(26):
 a=tau*j/26;d=rng.uniform(7,10)
 x,z=11.56*cos(a),11.56*sin(a)
 rod((d*cos(a),-rng.uniform(5,11),d*sin(a)),(x,-1.46,z),.38,[rock,slate,dark][j%3],2.92,6,noise=.2)
 pillar(x,-1.71,z,1.53,2.03,jade,2.46,7,noise=.18)
 if j%3==0:
  for k in range(4):
   b=a+.036*k
   rod((13.48*cos(b),-.14,13.48*sin(b)),(13.8*cos(b),-rng.uniform(2,7),13.8*sin(b)),.21,jade,.03,4)
for j in range(36):
 a=tau*j/36
 if abs(cos(a))>.21 and abs(sin(a))>.21:
  x,z=13.24*cos(a),13.24*sin(a)
  pillar(x,-.24,z,.59,.76,rock,.57,6,noise=.2)
  pillar(x,.3,z,.24,.59,'85b958',.45,7)
  if j%3==0:lantern(x,.56,z)
pillar(0,-.69,0,.69,14,gold,14,32)
pillar(0,-.41,0,.42,13.88,'689e68',13.82,32)
for k in range(3):
 for j in range(16):
  a=j*pi/8
  box((3.7+k)*sin(a),.014,(3.7+k)*cos(a),1.2+k*.35,.055,.81,rock if k!=1 else gold,a)
emit('Cloud')
for j in range(16):
 box(0,-.11,j-7.5,4,.22,.93,oak if j%2 else brass)
 for k in [-1,1]:
  if j%3==0:bark(k*2,-.51,j-7.5,1.57)
for k in [-1,1]:rod((k*2,.86,-8),(k*2,.86,8),.07,gold)
emit('Bridge')
export('monuments')
