"""Cypress Rise riverfolk kit. Blender --background --factory-startup -P blender/cypress/settlers.py"""
from pathlib import Path
helpers=Path(__file__).with_name('courts.py').read_text()
exec(helpers[:helpers.index('# A ceremonial hall')])
rose=0xc74458
copper=0xbb623b
jade=0x23977f
mint=0x7ff5da
indigo=0x514283
models=[]
def start(k):
 models.append(k);group(k)
def bud(x,y,z,r,c):
 ell(x,y,z,r,r,r,c,8,4)
def sprig(x,y,z,r,c):
 tube((x,y,z),(x,y+r*2,z),.027,.019,green,5)
 for j in range(4):
  a=j*pi*.5;u=x+r*cos(a);v=z+r*sin(a)
  tube((x,y+r,z),(u,y+1.7*r,v),.38*r,.01,jade if j%2 else green,5)
  bud(x+.44*r*cos(a),y+2*r,z+.44*r*sin(a),r*.43,c)
 bud(x,y+2.3*r,z,r*.27,gold)
def star(x,y,z,r,c):
 for j in range(4):box(x,y,z,.18*r,2*r,.05,c,roll=pi*j/4)
 roundel(x,y,z-.035,.35*r,cream)
for key,w,d in [('Croft',4,4),('Smithhall',5.4,4.6),('Manor',7,5.4),('Moonspire',4.8,4.8),('Citadel',6,6)]:
 models.append(key)
 high=key=='Moonspire'
 extension(key,w,d,8.47 if high else 4.55 if key=='Citadel' else 0,key=='Manor',high)
 for s in [-1,1]:
  group(key+('Front' if s<0 else 'Back'))
  z=s*d/2
  if key in ('Manor','Citadel'):arch(0,z,1.1,2.39)
  for t in [-1,1]:
   x=t*(w/2-.19)
   if key=='Croft':
    for j in range(4):
     box(t*1.54,.64+j*.86,z,.117,1.1,.17,beam,roll=(-1)**j*.76)
    box(x,1.95,z,.17,3.88,.17,dark)
    box(1.54*t,1.13,z+.15*s,.85,.32,.44,oak)
    for k in range(3):sprig(t*1.54+.24*(k-1),1.28,z+.15*s,.15,rose)
   if key=='Smithhall':
    box(x,2,z,.19,4,.24,iron)
    for j in range(5):box(x,.38+j*.78,z,.26,.12,.28,copper)
   if high:
    for j in range(3):jewel(1.77*t,.75+j*1.04,z,.215,indigo if j%2 else mint)
  group(key+'Roof')
  if key=='Croft':
   for j in range(5):
    box(0,4.1+j*.35,z,3.8-.75*j,.36,.22,oak)
   for t in [-1,1]:tube((0,5.98,z),(2.18*t,4.05,z),.11,.11,beam,6)
   roundel(0,4.86,z,.42,dark);roundel(0,4.86,z+s*.08,.32,lit)
  elif key=='Smithhall':
   x=1.88*s
   for j in range(8):box(x,4.29+j*.35,.55,.69,.34,.77,iron if j%3 else copper)
   for y,c in [(7,copper),(7.2,iron),(7.31,gold)]:box(x,y,.55,.91,.13,.93,c)
   if s<0:
    box(0,3.89,z-.27,1.75,.81,.2,iron)
    for t in [-1,1]:
     box(0,3.9,z-.4,.083,1,.09,gold,roll=.83*t)
     box(-.32*t,4.2,z-.4,.51,.19,.12,trim,roll=.83*t)
  elif key=='Manor':
   for t in [-1,1]:
    pillar(t*3.13,z*.85,4)
    spire(t*3.13,z*.85,4.12,.69,2.1)
   for j in range(9):
    x=(j-4)*.73
    box(x,4.36,z,.14,.62,.2,trim);jewel(x,4.74,z,.11,gold)
   box(0,4.58,z,6.2,.11,.21,gold)
  elif high:
   for j in range(2):
    x=1.96*s;u=(2*j-1)*1.96
    spire(x,u,8.66,.49,2.23)
    jewel(x,11.32,u,.34,mint)
   for j in range(8):
    a=j*pi/4
    jewel(1.97*sin(a),9.46,1.97*cos(a),.19,indigo)
  else:
   for t in [-1,1]:
    x=t*2.58
    cyl(x,4.88,z*.86,.56,1.65,stone,10)
    for y in [4.61,5.53]:cyl(x,y,z*.86,.63,.12,gold,10)
    spire(x,z*.86,5.66,.66,1.83)
 if high:
  rim(0,9.46,0,1.95,.06,gold);jewel(0,13.04,0,.49,mint)
  group(key+'Gallery')
  surface(w,d,0,0,2)
  for s in [-1,1]:
   for j in range(5):
    for x,z in [(2.25*s,j-2),(j-2,2.25*s)]:cyl(x,.41,z,.06,.85,gold,6)
   box(2.25*s,.84,0,.13,.1,4.6,slate);box(0,.84,2.25*s,4.6,.1,.13,slate)
start('Footing')
for i in [-1,1]:
 for j in [-1,1]:
  box(.5*i,-.24,.5*j,.98,.52,.98,stone)
  box(.5*i,.032,.5*j,.98,.04,.98,trim)
  box(.5*i,.057,.5*j,.49,.013,.49,slate,pi/4)
  box(.5*i,.067,.5*j,.28,.013,.28,gold,pi/4)
start('Span')
for j in range(12):box((j-5.5)/3,.008,0,.319,.104,2.4,oak)
for s in [-1,1]:
 z=s*1.1
 for y,c in [(-.18,beam),(.44,oak),(.96,beam)]:box(0,y,z,4,.119,.13,c)
 for j in range(5):
  x=(j-2)*.924
  box(x,.043,z,.2,2.05,.2,dark);box(x,1.07,z,.24,.14,.24,gold)
  if j!=4:
   for t in [-1,1]:box(x+.462,.69,z,.071,1.04,.07,pine,roll=t*1.05)
  if j in (0,4):lamp(x,1.37,z,.72)
start('Wardwall')
stoneface(0,0,4,2.5)
for y,c in [(.18,iron),(2.4,gold),(2.55,trim)]:box(0,y,0,4,.16,.64,c)
for j in range(4):
 x=j-1.5;box(x,2.87,0,.63,.56,.47,stone);box(x,3.16,0,.68,.1,.55,trim)
for s in [-1,1]:
 for j in range(3):box(s*1.49,1.33+j*.4,-.24,.51,.5,.073,rose)
 star(s*1.49,1.95,-.31,.21,gold)
start('Allotment')
for s in [-1,1]:
 box(0,.18,s*.78,2.96,.36,.15,oak);box(s*1.42,.18,0,.15,.36,1.57,oak)
 for t in [-1,1]:cyl(s*1.4,.24,t*.79,.134,.48,beam,8);cyl(s*1.4,.49,t*.79,.15,.06,gold,8)
for i in range(6):box((i-2.5)*.44,.185,0,.42,.32,1.4,dark)
for key,col in [('Grain',gold),('Flax',blue),('Berry',rose),('LotusBloom',0xc1a2ff)]:
 group(key)
 for i in range(6):
  for j in [-1,1]:sprig((i-2.5)*.44,.0,j*.36,.24+rng(.01,.09),col)
start('Rosewalk')
for j in range(7):
 x=(j-3)*.42
 cyl(x,.24,0,.21,.46,trim,8,.27);cyl(x,.47,0,.28,.1,gold,8)
 sprig(x,.47,0,.24+.06*cos(j*pi),rose if j%2 else cream)
start('Eyrie')
for y,r,c in [(-.06,1.98,stone),(.034,1.92,gold),(.069,1.82,slate)]:cyl(0,y,0,r,.08,c,24)
for j in range(12):
 a=j*pi/6;box(1.5*sin(a),.124,1.5*cos(a),.28,.027,.39,gold,-a+pi/4)
rim(0,.13,0,1.03,.05,mint)
for s in [-1,1]:
 x=s*1.26;z=1.1
 lathe(x,z,[(.02,.31),(.42,.17),(1.71,.11),(1.86,.29)],gold,8)
 jewel(x,2.24,z,.39,mint)
start('Bazaar')
box(0,.52,0,3,1,.98,oak)
for i in range(11):
 x=(i-5)*.29
 for z,y,d,p in [(0,2.63,1.76,-.21),(-.84,2.26,.39,1.57)]:box(x,y,z,.29,.1,d,rose if i%2 else cream,pitch=p)
 box(x,.5,-.51,.265,.91,.08,pine)
 for j in range(3):bud(x,1.1+.12*(j%2),j*.28-.25,.15,[green,rose,gold][i//4])
for s in [-1,1]:
 cyl(1.44*s,1.41,.33,.09,2.82,beam)
 lamp(s*1.44,1.96,-.34,.75)
start('Vein')
for i in range(8):
 a=i*pi/4
 ell(.49*sin(a),.19,.49*cos(a),.42,rng(.35,.74),.44,iron,7,4)
 tube((0,.2,0),(.75*sin(a),rng(.72,1.46),.75*cos(a)),.22,.02,gold if i%2 else copper,5)
start('Geode')
for i in range(7):
 a=i*2*pi/7
 ell(.42*sin(a),.19,.42*cos(a),.38,.43,.37,indigo,7,4)
 tube((0,.2,0),(.72*sin(a),rng(.88,1.65),.72*cos(a)),.26,.02,mint,6)
def cabinet(w,h,d):
 box(0,h/2,0,w-.06,h-.1,d-.03,beam)
 for y in [.071,h-.071]:box(0,y,0,w+.1,.142,d+.08,oak)
 for s in [-1,1]:
  for t in [-1,1]:
   x=s*(w*.5-.08);z=t*(d*.5-.08)
   box(x,h/2,z,.16,h,.16,dark)
   for y in [.14,h-.14]:box(x,y,z,.18,.09,.18,gold)
start('Strongbox')
cabinet(1.72,1.17,.87)
for j in range(3):
 for s in [-1,1]:
  x=s*.35;y=.291+.29*j
  box(x,y,-.44,.667,.26,.08,pine)
  roundel(x,y,-.52,.074,gold)
start('Loom')
cabinet(1.72,.67,.93)
for s in [-1,1]:box(s*.76,1.27,.29,.123,1.78,.15,oak)
for j in range(13):
 x=(j-6)*.103
 box(x,1.38,.15,.099,1.18,.041,jade if j%3 else gold,pitch=-.19)
 for k in [-1,1]:box(x,1.3+.06*k*abs(j-6),.071,.1,.115,.06,cream)
for y,z in [(.8,0),(1.94,.25)]:tube((-.96,y,z),(.96,y,z),.084,.084,dark)
start('Alembic')
cabinet(1.9,.91,.94)
for x,r,c in [(-.6,.19,rose),(-.25,.135,blue),(.39,.38,jade)]:
 lathe(x,0,[(.91,.6*r),(1.15,r),(1.36,.31*r),(1.54,.26*r)],c,10)
 cyl(x,1.53,0,.39*r,.08,gold,10)
for j in range(4):rim(.39,1.54+.091*j,0,.21,.022,copper,16)
tube((.39,1.58,0),(.39,2,0),.07,.07,copper);tube((.39,2,0),(-.59,1.7,0),.06,.035,copper)
start('Runestone')
lathe(0,0,[(0,.64),(.15,.65),(.3,.44),(.91,.36),(1,.62),(1.14,.61)],slate,8)
for y,r in [(.25,.53),(.89,.45),(1.11,.64)]:cyl(0,y,0,r,.09,gold,8)
jewel(0,1.79,0,.52,mint)
for i in range(12):jewel(.53*sin(i*pi/6),1.47,.53*cos(i*pi/6),.086,gold)
start('Inglenook')
box(0,1.26,.28,2.29,2.5,.34,iron)
for s in [-1,1]:
 for i in range(7):box(s*.91,.16+i*.31,0,.49,.29,.89,stone)
 lamp(.81*s,2.48,0,.7)
for y in [.11,1.94,2.14]:box(0,y,0,2.45,.17,1.07,trim if y!=1.94 else gold)
for i in range(7):
 x=(i-3)*.18
 cyl(x,.56+.13*cos(i*2),-.19,.19,.81+.33*cos(i*2),lit if i%2 else copper,6,.01)
star(0,2.52,.014,.33,gold)
start('Firefly')
lathe(0,0,[(0,.32),(.16,.27),(.27,.1),(1.41,.068),(1.56,.28)],gold,8)
lamp(0,1.98,0,1.35)
for s in [-1,1]:
 tube((0,1.19,0),(.42*s,1.51,0),.053,.032,gold)
 lamp(.42*s,1.74,0,.64)
start('Sunset')
for w,h,z,c in [(2.32,1.55,0,beam),(2.24,1.48,-.048,gold),(2.12,1.36,-.087,indigo)]:box(0,.8,z,w,h,.091,c)
roundel(.38,.99,-.17,.34,lit)
for i in range(15):
 x=(i-7)*.135
 h=.34+.27*abs(cos(i*.65))
 box(x,.12+h/2,-.194,.136,h,.061,slate)
 if i<6:tube((x,h, -.24),(x,h+rng(.24,.77),-.24),.104,.002,night,5)
for i in range(6):box(.41,.22+i*.048,-.241,rng(.1,.52),.021,.04,cream)
start('Showcase')
cabinet(1.41,.94,.89)
for x in [-.56,.56]:
 for z in [-.29,.29]:cyl(x,1.56,z,.045,1.25,gold,8)
box(0,2.21,0,1.4,.15,.88,slate)
lathe(0,0,[(.94,.35),(1,.35),(1.07,.11),(1.23,.09),(1.51,.35),(1.64,.37)],gold,12)
for j in range(8):jewel(.33*sin(j*pi/4),1.64,.33*cos(j*pi/4),.11,rose)
jewel(0,1.8,0,.22,mint)
start('Tea')
cyl(0,.92,0,.91,.13,pine,24);cyl(0,.83,0,.9,.06,gold,24)
lathe(0,0,[(0,.59),(.13,.51),(.33,.18),(.84,.29)],dark,12)
for i in range(5):
 x=.62*sin(i*pi*.4);z=.62*cos(i*pi*.4)
 cyl(x,1,z,.17,.04,cream);cyl(x,1.11,z,.088,.18,verd,12,.12);cyl(x,1.2,z,.13,.027,gold)
bud(0,1.22,0,.29,copper);cyl(0,1.51,0,.12,.09,gold)
exec(lib[lib.index('exec(source[source.index("mat=bpy'):lib.index(" if key in ['Rampart'")])
for ob in sc.objects:
 if ob.name in ('Wardwall','Inglenook','Strongbox','Span','Loom','Sunset','Showcase','Footing','Bazaar'):
  mod=ob.modifiers.new('Chamfer','BEVEL');mod.width=.012;mod.segments=1;mod.limit_method='ANGLE';mod.angle_limit=1.39
bpy.ops.export_scene.gltf(filepath=str(out/'settlers.glb'),export_format='GLB',export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression',export_yup=True,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
objects=list(sc.objects)
def show(o,key):
 return o.name.startswith(key) and ('_' not in o.name or o.name.endswith(('W1','F2','R0')))
def locate(o,x,y):
 o.location=(x,y,(8.47 if o.name.startswith('Moon') else 4.55) if o.name.endswith('Deck') else 4.55 if o.name.endswith('Gallery') else 0)
for o in objects:
 o.hide_render=True
 for i,key in enumerate(models):
  if show(o,key):
   o.hide_render=False
   if i<5:locate(o,(i-2)*6.55,-6)
   elif i<14:locate(o,(i-9)*3.75,1)
   else:locate(o,(i-18)*2.96,5)
exec(helpers[helpers.index('def aim(o,t)'):helpers.index('bpy.context.preferences.filepaths')])
cam.location=(-5,48,22);aim(cam,(0,0,4.9));cam.data.ortho_scale=41
sc.render.filepath=str(root/'previews/settlers-kit.png')
bpy.ops.render.render(write_still=True)
sc.cycles.samples=3
exec(helpers[helpers.index('sc.render.film_transparent'):])
