"""Rigid articulated reliquaries. Blender 5.3, factory startup, project root.
One vertex-painted material. +Y in author coordinates becomes +Z in Three.
One 24 Hz reel is sliced on import. Never touches an interactive file."""
import bpy,bmesh,math,os,random
from mathutils import Vector
from math import pi,sin,cos
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
random.seed(219)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=24
scene.frame_start=0
scene.frame_end=144
mat=bpy.data.materials.new('Antique enamel')
mat.use_nodes=True
nodes=mat.node_tree.nodes
bs=nodes.get('Principled BSDF')
bs.inputs['Metallic'].default_value=.27
bs.inputs['Roughness'].default_value=.49
paint=nodes.new('ShaderNodeVertexColor')
paint.layer_name='Patina'
mat.node_tree.links.new(paint.outputs[0],bs.inputs['Base Color'])
brass=0xe6ad50
onyx=0x181627
ivory=0xffedb7
stone=0x50506a
pale=0x8a859a
iron=0x282537
palettes=[(0x983526,0xff702f,0x422436),(0x3863ab,0x7cfaff,0x232c54),(0x247167,0xa1ff82,0x443037),(0x563884,0xff75d2,0x241d47),(0x466651,0xffdb4a,0x253339)]
def xyz(p):
 x,y,z=p
 return Vector((x,-y,z))
def begin():
 global verts,faces,tints
 verts=[];faces=[];tints=[]
def ringstack(rings,c):
 base=len(verts);n=len(rings[0])
 for j,row in enumerate(rings):
  for k,v in enumerate(row):
   verts.append(tuple(v))
   shade=(.79+.19*j/(len(rings)-1))*(.95+.1*random.random())
   tints.append(tuple((((c>>i)&255)/255)**2.2*shade for i in (16,8,0))+(1,))
   if j:
    b=base+n*(j-1);l=(k+1)%n
    faces.append((b+k,b+l,b+l+n,b+k+n))
 faces.extend([tuple(base+i for i in reversed(range(n))),tuple(len(verts)-n+i for i in range(n))])
def gem(p,r,c,n=10):
 x,y,z=r
 ringstack([[xyz(p)+Vector((x*f*cos(2*pi*i/n),y*f*sin(2*pi*i/n),z*h)) for i in range(n)] for f,h in [(.36,-.96),(.84,-.62),(1,0),(.81,.68),(.34,.97)]],c)
def horn(points,rads,c,n=7):
 path=list(map(xyz,points));rows=[]
 for j,p in enumerate(path):
  d=(path[min(j+1,len(path)-1)]-path[max(j-1,0)]).normalized()
  if not j:a=d.orthogonal().normalized()
  b=d.cross(a).normalized();a=b.cross(d).normalized()
  rows.append([p+rads[j]*(a*cos(2*pi*k/n)+b*sin(2*pi*k/n)) for k in range(n)])
 ringstack(rows,c)
def bar(p,q,w,c,end=None,n=7):horn([p,q],[w,w if end==None else end],c,n)
def block(p,r,c,b=.04):
 x,y,z=r;b=min(x*.4,y*.4,z*.45,b)
 ringstack([[xyz(p)+Vector((a*(x-u),d*(y-u),h)) for a,d in [(-1,-1),(1,-1),(1,1),(-1,1)]] for h,u in [(-z,b),(-z+b,0),(z-b,0),(z,b)]],c)
def band(p,r,t,c,n=20):
 for i in range(n):
  a,b=2*pi*i/n,2*pi*(i+1)/n
  bar((p[0]+r*sin(a),p[1],p[2]+r*cos(a)),(p[0]+r*sin(b),p[1],p[2]+r*cos(b)),t,c,n=5)
def finish(name,p=(0,0,0),parent=None):
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata(verts,[],faces)
 bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(mesh);bm.free()
 mesh.validate();mesh.update()
 col=mesh.color_attributes.new(name='Patina',type='FLOAT_COLOR',domain='POINT')
 for a,b in zip(col.data,tints):a.color=b
 mesh.materials.append(mat)
 o=bpy.data.objects.new(name,mesh);scene.collection.objects.link(o);o.parent=parent;o.location=xyz(p)
 return o
def motion(o,part,i,s=1):
 base=o.location.copy()
 for k in range(6):
  for f in (0,6,12,18,23,24):
   if f==24 and k<5:continue
   u=min(1,f/23);wave=sin(2*pi*u);pulse=sin(pi*u);snap=sin(pi*u)**2
   lift=[.028*pulse,.05*abs(wave),.13*wave,.25*snap,-.11*pulse,-.48*u*u][k]
   pitch=[-.03*pulse,.045*wave,.44*wave,.48*wave,-.35*pulse,-1.29*u*u][k]
   tilt=[0,.07*wave,.22*snap,0,.2*pulse,.26*u][k]
   if part=='body':
    o.location=base+Vector((0,-(.28*snap if k==2 else 0),lift))
    o.rotation_euler=(pitch,tilt,0)
   if part=='head':o.rotation_euler=(-pitch*.48,0,[.11*wave,.067*wave,0,.32*wave,0,0][k])
   if part=='arm':
    flap=[.06*pulse,(.55 if i in [1,3] else .26)*wave,.95*wave,1.15*snap,-.42*pulse,-.6*u][k]
    if i==3:flap=flap*.46+.22*wave
    if i==0:flap=s*flap*.7
    o.rotation_euler=(-.4*flap,-s*flap,-s*((.48+.085*i)*snap if k==2 else .07*wave))
   if part=='foot':
    step=s*wave if k==1 else 0
    o.location=base+Vector((0,.35*step,.23*max(0,step)))
    o.rotation_euler=(.38*step,0,0)
   if part in ['body','foot']:o.keyframe_insert(data_path='location',frame=k*24+f)
   o.keyframe_insert(data_path='rotation_euler',frame=k*24+f)
for i,(shell,light,dark) in enumerate(palettes):
 prefix='F'+str(i)
 root=bpy.data.objects.new(prefix,None);scene.collection.objects.link(root)
 begin()
 gem((0,0,0),(.69,.52,.6),dark,12)
 for j in range(4):
  gem((0,.28,-.38+j*.19),(.46+j*.053,.26,.15),brass if j==2 else shell)
 for s in [-1,1]:
  for j in range(3):
   gem((s*(.46+.065*j),-.08,.04+j*.17),(.28,.48,.19),shell if j!=1 else brass)
  horn([(s*.22,-.33,.24),(s*.35,-.5,.66),(s*.53,-.61,1.04)],[.18,.11,.01],light)
 gem((0,.55,.09),(.21,.08,.24),onyx,6)
 gem((0,.625,.09),(.13,.057,.18),light,6)
 body=finish(prefix+'Torso',(0,0,.98),root);motion(body,'body',i)
 begin()
 gem((0,0,.03),(.57 if i==4 else .44,.44,.42),shell,12)
 if i==0:
  block((0,0,.28),(.48,.38,.18),dark,.1)
  for x in [-.3,0,.3]:bar((x,.1,.31),(x,.02,.81-abs(x)),.11,brass,.018)
 if i==1:
  horn([(0,.3,.13),(0,.58,-.02),(0,.59,-.31)],[.17,.11,.01],brass)
 if i==2:
  gem((0,.28,-.11),(.26,.41,.28),ivory)
  gem((0,.64,-.08),(.16,.1,.11),onyx)
 if i==3:
  gem((0,.32,.05),(.45,.21,.43),brass,8)
  gem((0,.47,.06),(.37,.17,.37),onyx,8)
  gem((0,.59,.07),(.26,.1,.26),light,8)
  gem((0,.68,.07),(.072,.04,.24),onyx,6)
  for j in range(5):
   x=(j-2)*.105
   bar((x,.43,-.21),(x*1.4,.45,-.71+abs(x)),.062,ivory,.01)
 if i==4:
  gem((0,.26,-.16),(.64,.39,.23),onyx)
  gem((0,.24,-.27),(.67,.46,.16),brass)
  horn([(0,0,.32),(0,.05,.84),(0,.6,.78)],[.064,.045,.035],dark)
  gem((0,.61,.72),(.145,.145,.15),light)
 for s in [-1,1]:
  if i==2:
   horn([(s*.23,0,.2),(s*.57,0,.52),(s*.82,-.23,1),(s*.68,-.28,1.33)],[.145,.12,.085,.006],brass)
   for j in range(2):horn([(s*(.57+.15*j),-.12*j,.54+.25*j),(s*(.37+.15*j),0,.81+.26*j),(s*(.31+.17*j),0,1.08+.26*j)],[.09,.056,.005],ivory)
  if i==3:
   horn([(s*.25,0,.14),(s*.58,.04,.55),(s*.49,0,1.19)],[.18,.15,.01],brass)
   continue
  if i==1:
   horn([(s*.14,0,.12),(s*.41,.03,.29),(s*.73,-.18,.69)],[.21,.22,.01],light)
   gem((s*.214,.32,0),(.24,.14,.28),ivory if i==1 else dark)
  x=.37 if i==4 else .22
  gem((s*x,.432,.08),(.163,.069,.15),onyx)
  gem((s*x,.495,.069),(.098,.043,.094),light)
  gem((s*x,.537,.066),(.028,.012,.07),onyx)
  bar((s*.05,.5,.16),(s*(x+.23),.39,.32),.078,brass,.044)
  if i in [0,4]:bar((s*.42,.48,-.29),(s*.48,.62,.04),.092,ivory,.008)
 head=finish(prefix+'Mask',(0,.32,.49),body);motion(head,'head',i)
 for s,l in [(-1,'L'),(1,'R')]:
  begin()
  gem((0,0,0),(.29,.34,.31),brass)
  if i==3:
   for j in range(5):
    a=j*.41
    horn([(0,0,0),(s*(.92+.24*sin(a)),0,.87-a*.62),(s*(1.28-.26*j),.24,1.44-a*1.48)],[.1,.237,.012],light if j==0 else shell)
   bar((s*1.1,0,.85),(s*1.23,.14,-.54),.12,brass,.005)
  elif i==1:
   horn([(0,0,0),(s*.63,0,.26),(s*1.34,-.23,.67)],[.18,.153,.014],ivory if i==1 else brass)
   for j in range(7):
    a=j/7
    horn([(s*.93*a,0,.35*a),(s*(.41+1.04*a),0,.48*a-.26),(s*(.57+1.34*a),-.23,1.34*a-1.11)],[.14,.186,.009],[shell,dark,light][j%3],6)
  elif i==0:
   bar((0,0,0),(s*.55,.35,-.34),.19,dark)
   gem((s*.6,.36,-.26),(.39,.41,.36),shell)
   for d in [-1,1]:horn([(s*.6,.41,-.28),(s*(.65+d*.31),.64,.12),(s*(.65+d*.18),.75,.5)],[.18,.16,.01],brass if d==1 else light)
  else:
   horn([(0,0,0),(s*.32,.06,-.37),(s*.29,.28,-.88)],[.21,.24,.16],shell)
   gem((s*.29,.26,-.68),(.24,.27,.23),brass)
   for j in [-1,0,1]:bar((s*.29+j*.1,.31,-.76),(s*.29+j*.145,.57,-1.04),.072,ivory,.009)
  arm=finish(prefix+'Sail'+l,(s*.55,.06,.23),body);motion(arm,'arm',i,s)
  begin()
  for j in range(3 if i==0 else 1):
   x=s*(.46 if i==0 else .09);y=(j-1)*.36 if i==0 else 0
   horn([(0,y,0),(x,y,-.19),(x*1.2,y,-.57)],[.17,.16,.085],shell)
   gem((x*1.2,y+.1,-.61),(.18,.3,.12),dark)
   for q in [-1,1]:bar((x*1.2+q*.072,y+.2,-.6),(x*1.2+q*.098,y+.42,-.68),.065,brass,.01)
  foot=finish(prefix+'Foot'+l,(s*.285,0,.73),root);motion(foot,'foot',i,s)

# Architectural kit. Six metre walls and twelve metre rooms.
begin()
for j in range(4):
 for k in range(4):
  x=-4.5+3*j;y=-4.5+3*k
  block((x,y,-.21),(1.499,1.499,.2),random.choice([stone,0x49475b,0x46485b]),.048)
for s in [-1,1]:
 for j in range(4):
  for xy in [(4.8*s,j*3-4.5),(j*3-4.5,4.8*s)]:block((*xy,0),(.09,.09,.01),brass)
finish('Paving')
begin()
for j in range(8):
 for k in range(3):
  block((k*2-2,0,.5+j),(1,.37,.5),random.choice([iron,0x333349,0x353445]),.055)
for h in [.3,3.7,6.6,7.9]:block((0,0,h),(3,.56,.11),stone)
for x in [-2.78,2.78]:
 block((x,0,4),(.21,.6,4),stone)
 for h in [.68,3.36,6.21]:block((x,0,h),(.25,.66,.087),brass)
for s in [-1,1]:
 for j in range(5):block((s*(2.26-.37*j),0,5.9+j*.27),(.31,.55,.27),pale)
band((0,.47,3.6),1.14,.064,brass)
finish('Arcade')
begin()
for j in range(7):
 x=(j-3)*.7
 bar((x,0,.3),(x,0,6),.092,brass)
 bar((x,0,.46),(x,0,0),.15,ivory,.01)
for z in [.9,3.5,5.9]:block((0,0,z),(2.7,.1,.12),iron)
finish('Teeth')
begin()
for h,r,t,c in [(0,.88,.34,iron),(.34,.72,.2,brass),(.54,.55,2.5,stone),(3.04,.6,.15,brass),(3.19,.55,.55,iron),(3.74,.69,.17,brass)]:
 bar((0,0,h),(0,0,h+t),r,c,n=8)
for j in range(8):
 a=j*pi/4;x=.52*cos(a);y=.52*sin(a)
 bar((x,y,.64),(x,y,2.94),.07,pale)
 bar((x,y,3.8),(1.4*x,1.4*y,4.63),.14,ivory,.01)
gem((0,0,4.14),(.38,.38,.74),brass,6)
finish('Spire')
begin()
for j in range(16):
 a=j*pi/8;x,y=sin(a),cos(a)
 bar((x*2,y*2,-.03),(x*2,y*2,.1),.25,brass,n=5)
 bar((x*1.6,y*1.6,0),(x*1.6,y*1.6,.78),.12,ivory,.01)
finish('Snare')
begin()
for z,r,c in [(0,.71,iron),(.18,.55,stone),(.65,.4,brass)]:
 bar((0,0,z),(0,0,z+.44),r,c,n=8)
for r in [.88,.74]:band((0,0,1.86),r,.052,brass,24)
for s in [-1,1]:
 horn([(s*.36,0,.53),(s*1.02,0,1.65),(s*.91,0,2.6)],[.16,.093,.008],pale)
gem((0,0,1.86),(.28,.28,.53),ivory,6)
finish('Reliquary')
begin()
for j in range(13):
 a=(j-6)*.302
 x,z=sin(a),cos(a)
 bar((x,0,z),(1.4*x,0,1.4*z),.115,brass,.009)
band((0,0,0),1,.063,brass)
finish('Diadem')
begin()
for j in range(32):
 a=j*pi/16
 for r in [3,5.8]:
  b=a+pi/16
  bar((r*sin(a),r*cos(a),.012),(r*sin(b),r*cos(b),.012),.043,brass,n=4)
 bar((3*sin(a),3*cos(a),.012),(5.8*sin(a+.35),5.8*cos(a+.35),.012),.035,ivory,n=4)
finish('Orrery')
# Five distinct sanctum silhouettes, placed around the arena's outer drum.
for i,(shell,light,dark) in enumerate(palettes):
 begin()
 if i==0:
  for k in range(-2,3):
   h=3+.33*(k*k)
   bar((k*.88,0,0),(k*.88,0,h),.42,iron,n=9)
   for z in (.24,h-.41,h-.18):bar((k*.88,0,z),(k*.88,0,z+.11),.48,brass,n=9)
   horn([(k*.88,0,h),(k*.88,.1,h+.55),(k*.88-.18,.03,h+1.12)],[.34,.27,.01],light)
 elif i==1:
  for k in range(-3,4):
   h=5.3-abs(k)*.88
   horn([(k*.41,0,0),(k*.53,0,h*.61),(k*.69,0,h)],[.51,.39,.012],light if k%2 else shell,5)
 elif i==2:
  for s in [-1,1]:
   horn([(s*.4,0,0),(s*1.1,.1,1.4),(s*.82,0,2.8),(s*1.76,0,5)],[.58,.4,.25,.01],dark)
   for j in range(4):
    h=1.45+j*.77
    bar((s,.1,h),(s*2,.2,h+.7),.14,brass,.016)
    gem((s*1.86,.21,h+.67),(.73,.53,.21),shell)
    gem((s*1.95,.23,h+.55),(.48,.43,.22),light)
 elif i==3:
  band((0,0,2.8),2.21,.14,brass,20)
  band((0,0,2.8),1.88,.12,shell,20)
  gem((0,0,2.8),(.47,.21,1.5),light,6)
  for j in range(8):
   a=j*pi/4
   bar((1.99*sin(a),0,2.8+1.99*cos(a)),(2.7*sin(a),0,2.8+2.7*cos(a)),.26,ivory,.01)
 else:
  for j in range(-2,3):
   h=3.85-.48*abs(j)
   horn([(j*.66,0,0),(j*.83,.15,h),(j*.83,.48,h+.56)],[.16,.09,.035],shell)
   gem((j*.83,.48,h+.37),(.34,.34,.5),light,6)
   bar((j*.83,.48,h-.05),(j*.83,.48,h+.06),.38,brass,n=8)
 finish('Sanctum'+str(i))
scene.frame_set(0)
print('TRIS',sum(sum(len(f.vertices)-2 for f in ob.data.polygons) for ob in scene.objects if ob.type=='MESH'))
bpy.ops.export_scene.gltf(filepath=str(ROOT/'art/resonance/choir.glb'),export_format='GLB',export_animations=True,export_animation_mode='SCENE',export_frame_range=True,export_frame_step=2,export_force_sampling=True,export_optimize_animation_size=True,export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False)
for obj in scene.objects:
 if obj.parent==None and obj.name[0]!='F':obj.hide_render=True
for j in range(5):bpy.data.objects['F'+str(j)].location.x=(j-2)*4.8
for loc,energy,color in [((1,-7,8),2100,(1,.85,.68)),((3,3,5),1800,(.46,.72,1)),((-7,-5,4),880,(1,.8,.6))]:
 bpy.ops.object.light_add(type='AREA',location=loc)
 lamp=bpy.context.object;lamp.data.energy=energy;lamp.data.color=color;lamp.data.size=9
 lamp.rotation_euler=(Vector((0,0,1))-lamp.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-26,5))
cam=scene.camera=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=24
cam.rotation_euler=(Vector((0,0,1.29))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.world=bpy.data.worlds.new('Indigo');scene.world.color=(.044,.052,.092)
scene.render.engine='CYCLES';scene.cycles.samples=6;scene.cycles.use_denoising=True
scene.render.resolution_x=2160;scene.render.resolution_y=430;scene.render.resolution_percentage=100
scene.render.filepath=str(ROOT/'previews/resonance/cast.png')
bpy.ops.render.render(write_still=True)
