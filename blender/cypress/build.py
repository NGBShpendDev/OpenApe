"""Cypress Rise. Author in game metres, +Z south, +Y up. Mesh UVs store placement timing."""
import bpy, math,random,sys
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi
folder=Path(__file__).resolve().parent
root=folder.parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
random.seed(314)
rng=random.uniform
oak=0x99603a;pine=0xc08a50;dark=0x4a3028;beam=0x653c2b;iron=0x293745
gold=0xe2ad57;cream=0xffe3a0;stone=0x9a9994;trim=0xddd3b9;slate=0x24465b;verd=0x237c7a
night=0x152537;lit=0xffbb51;blue=0x48b9c9;red=0xa63640;green=0x538044;purple=0x744788
M={}
def group(key):
 global data
 data=M.setdefault(key,([],[],[],[]))
def piece(v,f,color,brightness=1):
 pos,fac,col,tex=data
 base=len(pos);mid=sum(p[1] for p in v)/len(v)
 tone=brightness*rng(.88,1.1)
 rgb=tuple(min(1,(((color>>n)&255)/255)**2.2*tone) for n in (16,8,0))
 seed=random.random()
 for x,y,z in v:
  pos.append((x,-z,y))
  col.append((*[c*(.86 if y<mid else 1) for c in rgb],1.))
  tex.append((min(.98,max(.01,mid/17)),seed))
 fac.extend([tuple(base+i for i in indices) for indices in f])
def tube(a,b,r,u,c,n=10):
 a=Vector(a);b=Vector(b);v=(b-a).normalized()
 s=v.cross(Vector((0,0,1) if abs(v.z)<.95 else (0,1,0))).normalized()
 t=v.cross(s)
 pts=[p+sz*(s*cos(i*2*pi/n)+t*sin(i*2*pi/n)) for p,sz in [(a,r),(b,max(.002,u))] for i in range(n)]
 piece(pts,[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],c)
def cyl(x,y,z,r,h,c,n=12,u=None):
 tube((x,y-h/2,z),(x,y+h/2,z),r,r if u is None else u,c,n)
def box(x,y,z,w,h,d,c,angle=0,pitch=0,roll=0):
 points=[]
 for k in [-1,1]:
  for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]:
   a,b,l=i*w/2,j*h/2,k*d/2
   a,b=a*cos(roll)-b*sin(roll),a*sin(roll)+b*cos(roll)
   b,l=b*cos(pitch)-l*sin(pitch),b*sin(pitch)+l*cos(pitch)
   points.append((x+a*cos(angle)-l*sin(angle),y+b,z+l*cos(angle)+a*sin(angle)))
 piece(points,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],c)
def panel(x,y,z,w,h,c,ang=0,d=.13):
 box(x,y,z,w,h,d,c,ang)
def lamp(x,y,z,s=1):
 for dy,r,h,c in [(-.31,.18,.12,iron),(-.23,.23,.065,gold),(0,.18,.43,lit),(.24,.23,.08,iron),(.31,.17,.1,gold)]:
  cyl(x,y+dy*s,z,r*s,h*s,c,8)
 for i in range(4):cyl(x+.15*s*sin(i*pi/2),y,z+.15*s*cos(i*pi/2),.025*s,.49*s,iron,5)
def window(x,y,z,w,h):
 panel(x,y,z,w+.26,h+.23,night,0,.22)
 panel(x,y,z-.125,w,h,lit,0,.06)
 for i in (-1,0,1):
  box(x+w*i/2,y,z-.17,.077,h+.1,.1,iron)
  box(x,y+i*h/2,z-.17,w+.18,.075,.1,iron)
 box(x,y-h/2-.1,z-.16,w+.54,.15,.4,trim)
def stoneface(x,z,width,h,vertical=False,y0=0,wood=False):
 rows=round(h/(.28 if wood else .48));height=h/rows
 for row in range(rows):
  count=1 if wood else max(1,round(width/1.4)+(row%2))
  for i in range(count):
   w=width/count;dy=y0+(row+.5)*height
   mid=-width/2+(i+.5)*w
   panel(x+(0 if vertical else mid),dy,z+(mid if vertical else 0),w-.018,height-.018,oak if wood else stone,pi/2 if vertical else 0,.28+rng(-.025,.025))
def roof(x,z,y,w,d,h,rows=10):
 # hipped slate courses, overhanging copper eaves
 for j in range(rows):
  t=j/rows;v=(j+1)/rows
  pts=[(x+a*(w/2*(1-.75*k)+.06*q),y+h*k-.035*q,z+b*(d/2*(1-.965*k)+.06*q)) for k,q in [(t,1),(v,0)] for a,b in [(-1,-1),(-1,1),(1,1),(1,-1)]]
  piece(pts,[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7),(3,2,1,0)],slate if j else verd)
 for a in (-1,1):
  for b in (-1,1):tube((x+a*w*.5,y,z+b*d*.5),(x+a*w*.125,y+h,z+b*d*.017),.09,.063,gold,7)
 box(x,y+h,z,.27*w,.16,.24,gold)
def spire(x,z,y,r,h):
 for i in range(8):
  cyl(x,y+(i+.5)*h/8,z,r*(1-i/8)**1.32+.05,h/8+.03,verd if i==0 else slate,12,r*(1-(i+1)/8)**1.32)
 cyl(x,y+h+.14,z,.06,.64,gold,8,.01)
 cyl(x,y+h-.11,z,.129,.22,gold)
def tower(x,z,r,h):
 n=12
 for j in range(int(h/.62)):
  v=h/int(h/.62)
  for k in range(n):
   a=(k+(j%2)*.5)*2*pi/n
   box(x+r*sin(a),(j+.5)*v,z-r*cos(a),r*.55,v-.027,.32,stone,a)
 for y,width,depth,c in [(.34,.24,.67,iron),(.78,.22,.17,trim),(h-.8,.25,.3,trim),(h-.58,.26,.14,gold),(h-.26,.39,.5,iron),(h+.05,.43,.14,trim)]:
  cyl(x,y,z,r+width,depth,c,n)
 for k in range(8):
  a=k*pi/4
  box(x+(r+.13)*sin(a),h+.43,z-(r+.13)*cos(a),.58,.72,.45,trim,a)
  box(x+(r+.13)*sin(a),h+.83,z-(r+.13)*cos(a),.66,.1,.53,gold,a)
  for w,d,c in [(.44,.23,iron),(.2,.25,lit)]:box(x+(r+d)*sin(a),h-2.1,z-(r+d)*cos(a),w,1.45,.075,c,a)
 spire(x,z,h+.1,r*.91,3.8)
def floorboards(w,d):
 box(0,-.12,d/2,w*2+.1,.22,d+.2,iron)
 for k in range(23):
  box(0,.016,(k+.5)*d/23,w*2,.045,d/23-.016,oak)
def main(key,w,d,h,wood):
 group(key+'Floor');floorboards(w,d)
 group(key+'Rear')
 stoneface(0,d,2*w,h,wood=wood)
 for s in [-1,1]:
  for x in [1.32,w-.14]:
   box(s*x,h/2,d-.18,.24,h,.23,beam)
  for y in [.19,h-.23]:box(s*w/2,y,d-.15,w,.27,.35,dark)
  lamp(s*1.35,2.27,d-.46)
 group(key+'Front')
 for s in [-1,1]:
  x=s*(w+1.36)/2
  stoneface(x,0,w-1.36,h,wood=wood)
  for k in (1.36,w):
   box(s*k,h*.5,0,.35,h,.45,dark if wood else trim)
   box(s*k,.39,0,.54,.76,.55,iron)
   box(s*k,h-.34,0,.52,.2,.6,gold)
  window(x,2.1,-.2,1.1 if wood else 1.72,1.7)
  lamp(s*1.4,2.7,-.51)
  tube((s*1.32,2.4,-.08),(s*.5,3.37,-.08),.16,.16,beam,6)
 box(0,h-.36,0,2*w+.54,.58,.53,dark)
 box(0,h-.08,0,2*w+.69,.12,.6,gold)
 panel(0,(3.12+h)/2,0,2.78,h-3.12,beam,0,.4)
 for s in (-1,1):
  group(key+('East' if s==1 else 'West'))
  for z,l in [(1.5,3),(d-(d-6)/2,d-6)]:
   stoneface(s*w,z,l,h,True,0,wood)
  box(s*w,(3.1+h)/2,4.5,.36,h-3.1,3.1,beam)
  for z in [0,3,6,d]:
   box(s*w,h/2,z,.41,h,.29,beam if wood else trim)
  for y in [.36,1.06]:
   for z in (1.5,d-.67):box(s*w,y,z,.36,.16,1.2,trim if not wood else pine)
 group(key+'Roof')
 roof(0,d/2,h,w*2+1.48,d+1.42,2.79 if wood else 3.55)
 for s in [-1,1]:
  box(.95*s,h+.1,-.32,2.55,.23,.43,beam,roll=-s*.68)
  box(.95*s,h+.29,-.39,2.65,.14,.46,gold,roll=-s*.68)
  tube((1.97*s,h-.79,-.36),(0,h+.76,-.36),.14,.14,slate,6)
 tube((0,h+.05,-.35),(0,h+.05,-.7),.55,.55,iron,12)
 tube((0,h+.05,-.66),(0,h+.05,-.75),.41,.41,gold,12)
 box(0,h+.05,-.82,.38,.38,.1,blue,roll=pi/4)
 for i in range(5):box(-w*.6,h+1.6+i*.47,d*.71,1.02,.48,.95,stone)
 box(-w*.6,h+3.88,d*.71,1.21,.22,1.13,iron)
main('Cabin',4,7,3.85,True)
main('Hall',5,9,4.55,False)
group('KeepRoof')
# bronze, limestone and tall panes above a stone great hall
box(0,6.42,4.5,10.24,3.84,9.23,stone)
for y,t,d,c in [(4.6,.34,.52,iron),(4.9,.12,.55,gold),(7.94,.33,.72,trim),(8.26,.28,.91,iron),(8.46,.13,1,gold)]:
 box(0,y,4.5,10+d,t,9+d,c)
for x in [-4,-2,0,2,4]:
 window(x,6.42,-.175,1.28,2.42)
 for z in (0,9):
  box(x,8.86,z,1,.96,.64,trim)
  box(x,9.38,z,1.17,.15,.8,slate)
for s in [-1,1]:
 for z in [1,3,5,7]:
  box(s*5.19,6.4,z,.16,2.44,1.31,iron)
  box(s*5.31,6.4,z,.13,2.2,1.04,lit)
  box(s*5.43,6.4,z,.14,2.5,.11,gold)
  box(s*5,8.83,z,.51,.92,1.07,trim)
 tower(4.68*s,.15,1.02,8.72 if s<0 else 9.65)
box(0,9.8,5,6.53,3,5.54,trim)
for x in (-2,0,2):window(x,9.82,2.13,1.44,2.56)
roof(0,5,11.32,7.59,6.69,3.11,10)
cyl(0,15.38,5,.053,2.4,gold)
group('Pennant')
for i in range(10):
 box(.1+i*.2,15.8,5+sin(i*.6)*.14,.23,1.12-i*.084,.06,red)
group('Board')
for x in [-.89,.89]:
 box(x,.72,-4.3,.2,1.58,.2,dark);lamp(x,1.8,-4.3,.7)
box(0,1,-4.3,1.92,.95,.17,oak)
box(0,1.04,-4.42,1.46,.67,.08,cream)
for i in range(4):box(-.32,.83+i*.12,-4.47,.55,.033,.02,beam)
box(.4,1,-4.49,.33,.33,.06,verd,roll=pi/4)
M['Board'][0][:]=[(x+.94,y,z) for x,y,z in M['Board'][0]]
for x in [-3.2,3.2,10,-10]:
 box(x,.54,-7,.25,1.22,.26,beam);lamp(x,1.52,-7)
group('Path')
for j in range(10):
 for i in [-1,0,1]:box(i*.97,.012,-.36-.73*j,.94,.054,.69,stone)
def bench(x,z,w,d,y,c=oak):
 for i in [-1,1]:
  for j in [-1,1]:box(x+i*(w/2-.11),y/2,z+j*(d/2-.11),.121,y,.125,dark)
 box(x,y,z,w,.17,d,c)
 box(x,y+.09,z,w+.04,.044,d+.05,gold)
def mat(x,z,w,d,c):
 for l,co in enumerate([night,gold,c]):
  box(x,.057+l*.008,z,w-.11*l,.016,d-.11*l,co)
 for i in [-1,1]:
  for j in [-1,1]:box(x+i*(w/2-.37),.083,z+j*(d/2-.37),.25,.02,.25,gold,pi/4)
def pot(x,y,z,scale=1):
 cyl(x,y+.24*scale,z,.23*scale,.47*scale,0x9a4a33,9,.34*scale)
 cyl(x,y+.49*scale,z,.365*scale,.09*scale,gold)
 for j in range(8):
  a=j*pi/4
  tube((x,y+.4*scale,z),(x+.45*scale*sin(a),y+rng(.82,1.37)*scale,z+.46*scale*cos(a)),.132*scale,.018*scale,random.choice([0x30895e,0x7f9947,0x436839]),6)
def bottle(x,y,z,c):
 cyl(x,y+.13,z,.1,.27,c,7,.115)
 cyl(x,y+.33,z,.066,.16,c,7)
 cyl(x,y+.43,z,.065,.066,pine,7)
def books(x,y,z,count):
 for j in range(count):
  h=rng(.32,.54)
  box(x+j*.152,y+h/2,z,.14,h,.33,random.choice([red,green,verd,slate,purple,oak]))
  box(x+j*.152,y+h*.76,z-.166,.11,.022,.02,gold)
group('Hearth')
for j in range(5):
 for s in [-1,1]:box(s*.82,.21+j*.39,6.51,.38,.36,.82,stone)
box(0,.11,6.33,2.39,.17,1.4,night)
box(0,1.08,6.87,1.64,1.84,.14,night)
box(0,2.11,6.51,2.32,.36,1,trim)
box(0,2.38,6.51,2.49,.18,1.13,beam)
for x in [-.73,0,.73]:lamp(x,2.79,6.48,.68)
for j in range(5):
 tube((-.56,.24,6.14+j*.129),(.56,.31,6.18+j*.137),.094,.086,dark)
 cyl(-.4+j*.2,.64,6.39,.17,rng(.59,1.1),lit,6,0)
group('Bed')
box(-2.55,.43,5.5,1.88,.46,2.42,beam)
box(-2.55,.76,5.5,1.83,.35,2.38,cream)
box(-2.55,.95,5.22,1.89,.13,1.8,verd)
box(-2.55,1,6.3,1.42,.2,.56,trim)
for i in [-1,1]:
 for j in [-1,1]:
  cyl(-2.55+i*.91,.81,5.5+j*1.25,.091,1.61,beam)
  cyl(-2.55+i*.91,1.66,5.5+j*1.25,.114,.15,gold)
group('Library')
for x in [1.55,2.62,3.7]:
 box(x,1.44,6.48,.11,2.88,.67,beam)
for i in range(5):
 y=.27+.64*i
 box(2.62,y,6.5,2.38,.12,.67,oak)
 if i<4:
  books(1.72,y+.06,6.48,5);books(2.79,y+.06,6.48,6)
lamp(2.64,3.27,6.49)
group('Kitchen')
bench(2.91,1.11,1.67,.92,.99)
cyl(2.68,1.41,1.15,.36,.61,iron,12,.51)
cyl(2.68,1.72,1.15,.52,.08,gold)
cyl(2.68,1.77,1.15,.453,.04,0xcf5631)
for i in range(3):bottle(3.37,1.1,.79+i*.3,[verd,red,green][i])
group('Rugs')
mat(0,3.05,2.81,4.9,red)
for j in range(4):
 for w,c in [(.77,gold),(.67,red),(.38,night)]:box(0,.097-w*.012,1.38+1.1*j,w,.01,w,c,pi/4)
group('Plants')
for s in [-1,1]:
 pot(1.98*s,0,-.65,1.3);pot(2.91*s,0,-.62,.77);pot(3.34*s,0,2.5,.94)
group('Banquet')
bench(-2.43,1.46,1.92,.99,.92)
for x in [-3.02,-1.97]:
 cyl(x,1.06,1.42,.28,.055,cream)
 bottle(x,1,1.71,green)
 bench(x,2.3,.56,.56,.51,red)
lamp(-2.44,1.4,1.36,.78)
group('Banner')
for s in [-1,1]:
 x=s*2.96
 box(x,3.54,8.7,1.45,2.1,.12,red)
 box(x,2.58,8.7,1.03,1.03,.13,red,roll=pi/4)
 for w,c in [(.71,gold),(.48,red),(.24,lit)]:box(x,3.35,8.53+w*.1,w,w,.1,c,roll=pi/4)
group('Crown')
for s in [-1,1]:
 x=s*2.52
 cyl(x,10.37,2.01,.08,2.66,gold)
 box(x,10,2,1.03,1.94,.11,purple)
 box(x,10,1.91,.48,.48,.1,gold,roll=pi/4)
for i in range(9):cyl(-1.2+i*.3,9.14,-.32,.112,.45+.65*abs(cos(i*pi/4)),gold,7,.01)
group('Lights')
for k in range(15):
 x=-4.9+.7*k
 lamp(x,3.58+.5*(x/5)**2,-.99,.54)
 if k:tube((x-.7,3.8+.5*((x-.7)/5)**2,-.99),(x,3.8+.5*(x/5)**2,-.99),.023,.023,dark,5)
for sign,name in [(1,'Roost'),(-1,'Arcade')]:
 x=8.5*sign
 group(name+'Floor')
 for j in range(14):box(x,.015,1.25+.5*j,7,.04,.487,pine)
 group(name+'Front');stoneface(x,1,7,3.95)
 for j in (-1,1):window(x+j*1.39,2.03,.82,1.76,2.42)
 group(name+'Back');stoneface(x,8,7,3.95);stoneface(12*sign,4.5,7,3.95,True)
 for j in range(3):
  box(x+(j-1)*2.97,1.98,7.81,.17,3.97,.3,dark)
  lamp(x+(j-1)*2.97,2.51,7.61,.85)
 # Inlaid panels on the return walls and colored pennants at each lintel
 for j in [-1,1]:
  for xx in [11.79,12.23]:
   box(xx*sign,2.06,4.5+j*1.5,.14,2.52,1.74,iron)
   box((xx+(.08 if xx>12 else -.08))*sign,2.05,4.5+j*1.5,.08,2.24,1.43,lit)
   box(xx*sign,2.05,4.5+j*1.5,.31,2.29,.075,beam)
   box(xx*sign,2.36,4.5+j*1.5,.31,.085,1.52,beam)
  box(x+j*1.55,2.6,8.23,1.16,2.25,.21,verd if sign>0 else purple)
  box(x+j*1.55,2.6,8.39,.63,.63,.1,gold,roll=pi/4)
 group(name+'Roof');roof(x,4.5,4,7.71,7.91,2.65)
 for j in (-1,1):
  box(x+j*3.38,1.96,1,.43,4,.43,trim)
  box(x+j*3.38,3.72,1,.57,.14,.57,gold)
 box(x,3.88,1,7.23,.26,.69,beam)
 box(x,3.66,.55,6.72,.29,.2,verd if sign>0 else purple)
 for a,c in [(.91,iron),(.76,gold),(.62,verd if sign>0 else purple),(.26,lit)]:
  box(x,3.58,.25+.2*a,a,a,.18,c,roll=pi/4)
group('RoostGear')
mat(8.5,4.5,5.82,5.52,verd)
for i in range(16):
 a=i*pi/8
 box(9.49+1.47*sin(a),.32,5.62+1.47*cos(a),.68,rng(.47,.69),.33,oak,-a)
cyl(9.49,.29,5.62,1.46,.31,red,24)
for x in [6.3,7.28]:
 cyl(x,.43,6.84,.47,.84,beam)
 cyl(x,.89,6.84,.51,.1,gold)
 cyl(x,1.22,6.84,.28,.6,blue if x<7 else purple,8,.16)
for i in range(3):
 x=7.6+i*1.42
 cyl(x,.67,1.85,.061,1.34,gold)
 for j,(r,c) in enumerate([(.65,iron),(.56,gold),(.46,red),(.34,cream),(.22,red)]):
  tube((x,1.71,1.81+j*.046),(x,1.71,1.86+j*.046),r,r,c,24)
group('RoostDome')
cyl(8.5,6.32,4.5,1.19,.44,gold)
spire(8.5,4.5,6.54,1.15,2.29)
group('ArcadeGear')
mat(-8.42,4.6,5.84,5.9,purple)
bench(-8.63,4.32,3.27,1.8,1,beam)
box(-8.63,1.14,4.32,3.05,.064,1.62,0x197051)
for i in range(10):
 x=-9.32+.16*int(math.sqrt(i*2))
 cyl(x,1.235,4.31+(i%4-1.5)*.158,.077,.13,[red,blue,cream,lit][i%4],8)
tube((-7.32,1.23,3.69),(-9.96,1.23,3.69),.035,.012,pine)
for j in range(4):
 x=-10.72+j*1.35;c=[red,blue,green,purple][j]
 box(x,1.12,7,1.04,2.21,.97,c)
 box(x,1.73,6.49,.91,.85,.21,iron)
 box(x,1.73,6.37,.72,.61,.04,lit if j%2 else blue)
 box(x,1.16,6.32,1,.14,.55,night)
 cyl(x,1.33,6.17,.066,.25,gold)
 lamp(x,2.55,7,.72)
group('ArcadeDome')
cyl(-8.5,6.3,4.5,1.22,.63,gold)
cyl(-8.5,6.93,4.5,1.1,.76,verd,12,.62)
lamp(-8.5,7.78,4.5,1.32)
group('Garden')
for j in range(3):
 z=-5.32+j*1.26
 box(10,.21,z,3.79,.43,1,oak)
 box(10,.45,z,3.52,.064,.81,dark)
 for i in range(6):
  x=8.61+i*.56
  tube((x,.46,z),(x-.21,.86,z),.09,.025,green,6)
  tube((x,.46,z),(x+.23,.93,z),.09,.03,0x669a4b,6)
  cyl(x,.85,z,.14,.29,[purple,red,lit][j],7,.095)
group('Forge')
bench(-10,-4.52,3.92,1.48,.98)
for i in [-1,1]:
 for j in [-1,1]:box(-10+1.94*i,1.55,-4.5+j*.71,.16,3.16,.16,beam)
roof(-10,-4.5,3.09,4.89,2.68,1.43,6)
box(-10.83,1.54,-4.42,1.22,1,1,stone)
box(-10.83,1.52,-4.95,.94,.68,.13,night)
for i in range(5):cyl(-11.1+i*.14,1.42,-5.05,.09,rng(.3,.57),lit,7,.01)
for y,w in [(1.2,.92),(1.43,.58),(1.68,1.23)]:box(-9.13,y,-4.69,w,.232,.62,iron)
group('Fence')
for s in (-1,1):
 for i in range(11):
  z=-7+i*1.68
  box(13*s,.68,z,.24,1.36,.24,beam)
  if i<10:
   for y in [.38,.99]:box(13*s,y,z+.84,.11,.16,1.68,oak)
  if i%2==0:lamp(13*s,1.62,z,.64)
 for i in range(6):
  x=(3.2+i*1.96)*s
  box(x,.57,-7,.2,1.16,.2,beam)
  if i<5:
   for y in [.31,.88]:box(x+s*.98,y,-7,1.96,.15,.12,oak)
group('Fountain')
for y,r,h,c in [(.12,1.53,.24,iron),(.31,1.41,.2,trim),(.44,1.27,.1,blue),(.79,.32,.75,trim),(1.21,.89,.22,gold),(1.47,.22,.49,stone),(1.82,.48,.14,gold),(2.13,.14,.52,blue)]:
 cyl(-4,y,-2.48,r,h,c,20)
group('Beacon')
for i in range(7):
 cyl(3.98,.28+i*.55,-2.5,.44-i*.035,.58,slate,8)
cyl(3.98,4.16,-2.5,.7,.61,gold,8,.45)
lamp(3.98,5.11,-2.5,2)
group('GardenGate')
for s in (-1,1):
 for z in [-7,-5.3,-3.6]:
  x=s*2.35
  box(x,1.97,z,.18,4,.18,beam)
  box(x,3.9,z,.45,.18,.42,gold)
  lamp(x,3.28,z,.9)
  for j in range(4):cyl(x+rng(-.25,.25),rng(3.7,4.38),z+rng(-.4,.4),.36,.48,green,7,.16)
for z in [-7,-5.3,-3.6]:box(0,4.1,z,5.4,.27,.29,oak)
for x in [-2.35,2.35]:box(x,4.02,-5.3,.26,.28,4.8,oak)
group('Sanctum')
for s in (-1,1):tower(5*s,8.6,1.24,11.2)
group('Treasury')
for j in range(3):
 x=-3+j*3
 box(x,.49,8.04,1.56,.94,.97,beam)
 for i in [-1,1]:box(x+i*.55,.58,8.04,.122,1.1,1,gold)
 box(x,1.1,8.04,1.57,.21,.99,oak)
 cyl(x,1.49,8.04,.33,.61,[blue,gold,purple][j],6,.01)
group('Orchard')
for x in [-11.25,-9.55]:
 cyl(x,.27,-1.28,.67,.48,oak)
 cyl(x,1.45,-1.28,.17,2.56,beam,8,.093)
 for j in range(3):cyl(x,1.9+j*.49,-1.28,.87-j*.12,.76,[verd,green,0x83ab55][j],9,.76-j*.22)
 for j in range(12):
  a=j*pi/6
  cyl(x+.74*sin(a),2.05+.32*(j%3),-1.28+.74*cos(a),.137,.23,lit if j%2 else red,7,.096)
group('Apiary')
for x in [8.45,10.4]:
 bench(x,-1.18,1.26,1.25,.61)
 for j in range(6):
  cyl(x,.77+j*.21,-1.18,.59-j*j*.013,.23,pine if j%2 else gold,12)
 box(x,1.02,-1.73,.47,.19,.11,night)
group('Chimes')
for x in [-2.85,2.85]:
 tube((x,3.34,-.67),(x,3.34,-1.07),.045,.045,gold)
 for j in range(5):
  a=pi*.4*j;u=x+.24*sin(a);v=-1.05+.24*cos(a)
  tube((x,3.34,-1.05),(u,2.94,v),.019,.019,iron)
  cyl(u,2.55,v,.062,.79-.22*cos(a),gold if j%2 else verd)
group('Study')
for s in [-1,1]:
 x=3.72*s
 bench(x,5.7,1.11,1.09,.83)
 for i in range(3):box(x,.93+.1*i,5.7,.6,.093,.84,[red,verd,gold][i],.18*i)
 lamp(x,1.63,5.7,.83)
group('Canopy')
for x in [-3.46,-1.58]:
 for z in [4.3,6.51]:
  cyl(x,1.45,z,.072,2.9,pine);cyl(x,2.99,z,.135,.28,gold,9,.032)
 box(x,2.66,5.41,.14,.46,2.27,red)
box(-2.52,2.91,5.41,2.02,.14,2.34,red)
for j in range(8):box(-3.4+j*.25,2.74,4.24,.26,.41,.09,gold if j%2 else red)
# Join meshes only within one independently buildable or cutaway section.
mat=bpy.data.materials.new('Cypress pigments');mat.use_nodes=True
nt=mat.node_tree;bs=nt.nodes.get('Principled BSDF')
vc=nt.nodes.new('ShaderNodeVertexColor');vc.layer_name='Col'
nt.links.new(vc.outputs[0],bs.inputs['Base Color']);bs.inputs['Roughness'].default_value=.75
for key,(pos,fac,col,tex) in M.items():
 mesh=bpy.data.meshes.new(key);mesh.from_pydata(pos,[],fac);mesh.update()
 mesh.materials.append(mat)
 att=mesh.color_attributes.new(name='Col',type='BYTE_COLOR',domain='POINT')
 att.data.foreach_set('color',[a for row in col for a in row])
 uv=mesh.uv_layers.new(name='Assembly')
 uv.uv.foreach_set('vector',[v for loop in mesh.loops for v in tex[loop.vertex_index]])
 ob=bpy.data.objects.new(key,mesh);sc.collection.objects.link(ob)
print('CYPRESS',len(M),'modules',sum(len(m[1]) for m in M.values()),'faces')
bpy.ops.export_scene.gltf(filepath=str(root/'art/home/cypress.glb'),export_format='GLB',export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression',export_yup=True,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
for o in sc.objects:
 if o.name.startswith('Cabin') or o.name=='HallRoof':o.hide_render=True;o.hide_set(True)
def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
sc.world=bpy.data.worlds.new('Dawn');sc.world.color=(.27,.32,.41)
bpy.ops.mesh.primitive_plane_add(size=160,location=(0,0,-.025))
ground=bpy.context.object
lawn=bpy.data.materials.new('Moss');lawn.diffuse_color=(.09,.144,.087,1);ground.data.materials.append(lawn)
for xyz,power,width,color in [((11,6,19),4600,11,(1,.77,.51)),((-12,1,10),2600,9,(.58,.78,1)),((0,-11,17),3500,8,(1,.69,.39))]:
 bpy.ops.object.light_add(type='AREA',location=xyz)
 ob=bpy.context.object;ob.data.energy=power;ob.data.size=width;ob.data.color=color;aim(ob,(0,0,3))
bpy.ops.object.camera_add(location=(12,36,18.5))
cam=sc.camera=bpy.context.object;cam.data.lens=39;aim(cam,(0,-1,5.4))
sc.render.engine='CYCLES';sc.cycles.samples=5;sc.cycles.use_denoising=True
sc.render.resolution_x=1440;sc.render.resolution_y=900;sc.render.resolution_percentage=100
sc.view_settings.look='AgX - Medium High Contrast'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Cypress.blend'),compress=True)
sc.render.filepath='/private/tmp/cypress-keep.png';bpy.ops.render.render(write_still=True)
# Small, transparent catalogue portraits in the same palette as the world.
ground.hide_render=True
sc.render.film_transparent=True
sc.render.image_settings.file_format='WEBP'
sc.render.image_settings.color_mode='RGBA'
sc.render.image_settings.quality=90
sc.render.resolution_x=sc.render.resolution_y=240
cam.data.type='ORTHO';sc.cycles.samples=4
sets={k:[k] for k in M if not k.startswith(('Arcade','Roost','Cabin','Hall')) and k not in ('KeepRoof','Pennant','Path')}
for key in ['Roost','Arcade','Cabin','Hall']:sets[key]=[k for k in M if k.startswith(key)]
for wing in ['Roost','Arcade']:sets[wing]=[wing+'Floor',wing+'Gear']
sets['Keep']=[k for k in sets['Hall'] if k!='HallRoof']+['KeepRoof','Pennant']
for name,keys in sets.items():
 coords=[]
 for key in M:
  obj=sc.objects[key];obj.hide_render=key not in keys
  if not obj.hide_render:coords.extend(Vector(v) for v in obj.bound_box)
 lo,hi=[Vector(f(row) for row in zip(*coords)) for f in [min,max]]
 ctr=(lo+hi)*.5
 cam.location=ctr+Vector((-13,-27,26) if name=='Roost' else (13,24,25) if name=='Arcade' else (13,33,16))
 aim(cam,ctr);bpy.context.view_layer.update()
 cam.data.ortho_scale=max(abs(value) for v in coords for value in (cam.matrix_world.inverted()@v)[:2])*2.12
 sc.render.filepath=str(root/('art/home/'+name+'.webp'));bpy.ops.render.render(write_still=True)
