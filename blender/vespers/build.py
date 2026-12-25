"""The ferry bell, its escapement and the autumn creepers, in metres.
Y points away from Lantern Mire. All three rigid pivots share a hanging pin.
"""
from math import sin,cos,tau,pi
from mathutils import Vector as V
from pathlib import Path
from random import Random
import bpy,bmesh,os

root=Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
rng=Random(245)
rand=rng.uniform
gold=(.85,.395,.076)
amber=(1,.67,.215)
blue=(.025,.145,.16)
brass=(.35,.133,.035)
patina=(.018,.084,.075)
mats=[]
for name,metal,rough in [('Verdigris',.59,.37),('Fireglass',.18,.24),('SaffronVine',0,.85)]:
 m=bpy.data.materials.new(name)
 m.use_nodes=True
 bs=m.node_tree.nodes['Principled BSDF'].inputs
 bs['Base Color'].default_value=(1,1,1,1)
 bs['Metallic'].default_value=metal
 bs['Roughness'].default_value=rough
 if name=='Fireglass':
  bs['Emission Color'].default_value=(1,.35,.053,1)
  bs['Emission Strength'].default_value=3
 mats.append(m)

def start():
 global bm,tint
 bm=bmesh.new()
 tint=bm.verts.layers.float_color.new('Tint')
def vertex(p,c,w=1):
 v=bm.verts.new(p)
 v[tint]=(*[min(1,x*w) for x in c],1)
 return v
def finish(name,mat):
 if mat!=2:bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 bm.normal_update()
 me=bpy.data.meshes.new(name)
 bm.to_mesh(me)
 bm.free()
 me.materials.append(mats[mat])
 me.color_attributes.active_color=me.color_attributes.get('Tint')
 assert not me.validate()
 me.update()
 ob=bpy.data.objects.new(name,me)
 scene.collection.objects.link(ob)
 # Object space grain in the game. Store a uniform density auxiliary UV set
 # along the longest two axes of each face for offline material painting.
 uv=me.uv_layers.new(name='Grain')
 for poly in me.polygons:
  d=max(range(3),key=lambda j:abs(poly.normal[j]))
  for i in poly.loop_indices:
   v=me.vertices[me.loops[i].vertex_index].co
   uv.data[i].uv=(v[(d+1)%3],v[(d+2)%3])
 me.calc_loop_triangles()
 print('Bell kit',name,len(me.loop_triangles),'tris')
 return ob

def join(a,b,smooth=False):
 for i in range(len(a)):
  f=bm.faces.new([a[i-1],a[i],b[i],b[i-1]])
  f.smooth=smooth
def turn(rows,n=48,front=False):
 prev=None
 for r,z,col in rows:
  ring=[]
  for i in range(n):
   u=tau*i/n
   x,y=r*cos(u),r*sin(u)
   ring.append(vertex((x,z,y) if front else (x,y,z),col,rand(.82,1.05)))
  if prev:join(prev,ring,not front)
  prev=ring
def pole(a,b,r,s,c,n=7):
 a,b=V(a),V(b)
 w=(b-a).normalized()
 u=w.orthogonal().normalized()
 v=w.cross(u)
 rings=[[vertex(pt+(u*cos(tau*i/n)+v*sin(tau*i/n))*radius,c) for i in range(n)] for pt,radius in [(a,r),(b,s)]]
 join(*rings)
 for ring in rings:bm.faces.new(ring)
def spoke(a,r,y=0):
 return V((sin(a)*r,y,cos(a)*r))
def bead(a,r,size,w,y,c):
 at=spoke(a,r,y)
 dx=spoke(a+pi/2,w)
 dy=V((0,w*.84,0))
 rim=[vertex(at+v,c) for v in (dx,dy,-dx,-dy)]
 for sign in (-1,1):
  tip=vertex(at+spoke(a,sign*size),c)
  for i in range(4):bm.faces.new((tip,rim[i-1],rim[i]))
def hoop(r,w,y,c):
 turn([(r-w,y,c),(r-.74*w,y-w,c),(r+.74*w,y-w,c),(r+w,y,c),(r+.7*w,y+w,c),(r-.7*w,y+w,c),(r-w,y,c)],72,True)

start()
# Sand-cast, hollow flare, rolled lip, rope fillets and inset enamel.
turn([(.07,-.56,patina),(.87,-.55,brass),(1.29,-.87,patina),(1.4,-1.1,blue),
 (1.47,-2.2,patina),(1.61,-3,blue),(1.92,-3.62,patina),(2.35,-3.99,brass),
 (2.58,-4.11,gold),(2.6,-3.94,amber),(2.43,-3.86,gold),(2.35,-3.8,brass),
 (2.14,-3.59,blue),(2.12,-3.52,gold),(2.12,-3.43,amber),(1.99,-3.38,gold),
 (1.8,-2.97,blue),(1.77,-2.8,blue),(1.7,-2.53,patina),(1.59,-1.34,blue),
 (1.67,-1.3,gold),(1.66,-1.22,amber),(1.58,-1.19,gold),(1.56,-.99,patina),
 (1.4,-.79,blue),(1.13,-.59,gold),(.65,-.47,brass),(.07,-.48,patina),(.07,-.56,patina)])
for a in [i*tau/18 for i in range(18)]:
 d=V((sin(a),cos(a),0))
 def at(r,z):return d*r+V((0,0,z))
 pole(at(1.6,-1.27),at(1.77,-2.85),.042,.066,gold,5)
 pole(at(1.77,-2.85),at(2.04,-3.41),.063,.019,amber,5)
 for sign in [-1,1]:
  side=V((cos(a),-sin(a),0))*sign
  pole(at(1.63,-1.53),at(1.7,-2.15)+side*.23,.047,.048,gold,4)
  pole(at(1.7,-2.15)+side*.23,at(1.78,-2.79),.045,.04,gold,4)
pole((0,0,-.72),(0,0,.24),.43,.36,gold,12)
pole((-1.63,0,0),(1.63,0,0),.19,.19,brass,12)
pole((0,0,-.32),(0,0,-4.68),.075,.149,brass)
turn([(.04,-4.99,brass),(.37,-4.68,gold),(.32,-4.43,amber),(.04,-4.22,brass)],16)
bell=finish('FerryBell',0)

start()
hoop(5.18,.21,0,blue)
hoop(5.48,.074,-.08,amber)
hoop(4.92,.063,-.12,gold)
hoop(3.99,.088,.03,brass)
for i in range(48):
 a=tau*i/48
 pole(spoke(a,5.29),spoke(a,5.77),.18,.155,brass,4)
 bead(a,5.19,.245,.13,-.245,amber)
 if i%2:continue
 bead(a,6.05,1.64 if i%6==0 else .96 if i%4==0 else .64,.32,-.05,gold if i%4==0 else blue)
 for s in (-1,1):
  pole(spoke(a,5),spoke(a+s*pi/24,4),.072,.032,gold,5)
dial=finish('TideDial',0)

start()
for s in (-1,1):
 pole((s*4.7,.12,2.1),(s*11.9,2,-1.8),.23,.44,blue,8)
 pole((s*4.7,.12,-2.1),(s*11.9,2,-1.8),.22,.31,gold,8)
 pole((s*5.31,.12,0),(s*11.9,2,2.8),.18,.21,brass,8)
 pole((s*1.35,0,0),(s*1.35,0,3.94),.085,.085,gold)
 for i in range(4):
  x=s*(6+i*1.17)
  y=.45+i*.32
  lo=2.1-(abs(x)-4.7)*.54
  hi=(abs(x)-5.31)*.425
  pole((x,y,min(lo,hi)),(x,y,max(lo,hi)+.28),.084,.12,gold)
  pole((x,y,max(lo,hi)),(x,y,max(lo,hi)+2.4-i*.34),.24,.012,amber)
  pole((x,y,lo),(x,y,-2.17-i*.72),.03,.027,brass)
  pole((x,y,-2.17-i*.72),(x,y,-2.94-i*.72),.21,.016,gold)
pole((-2.4,0,3.35),(2.4,0,3.35),.18,.18,blue)
frame=finish('BellYoke',0)

start()
hoop(4.69,.047,-.13,amber)
for i in range(24):
 a=tau*i/24
 bead(a,4.53,.37,.114,-.19,amber)
for s in (-1,1):
 for i in range(4):
  x=s*(6+i*1.17)
  pole((x,.45+i*.32,-2.17-i*.72),(x,.45+i*.32,-1.61-i*.72),.16,.11,amber)
lights=finish('BellLights',1)

start()
# A folded midrib keeps each leaf readable in silhouette. Indigo shadow,
# pomegranate red, citron and saffron tips. Grow from the broken arch cap.
wood=(.088,.042,.021)
palette=[(.14,.115,.014),(.27,.18,.015),(.37,.047,.011),(.75,.131,.013),(.97,.37,.024),(.98,.62,.072)]
def leaf(p,a,size,drop,col):
 d=V((cos(a),sin(a),-drop)).normalized()*size
 side=V((-sin(a),cos(a),rand(-.5,.5)))*size*.32
 mid=p+d*.46
 tip=p+d-V((0,0,.12*size))
 head=vertex(p,col,.55)
 base=vertex(tip,col,1.31)
 side.z+=.07*size
 for s in (-1,1):
  corner=vertex(mid+side*s-V((0,0,size*.12)),col,rand(.7,1.1))
  bm.faces.new([head,corner,base])
for j in range(10):
 a=j*2.4
 q=V((rand(-.43,.43),0,-.29))
 radius=rand(.95,2.1)
 for k in range(5):
  u=(k+1)/5
  at=V((1.37*radius*u*cos(a),.9*radius*u*sin(a),sin(pi*u)*.67-.44*u+rand(-.16,.16)))
  pole(q,at,.108-.017*k,.089-.017*k,wood,5)
  for h in range(17):
   angle=rand(0,tau)
   p=at.lerp(q,rand(0,.93))+V((0,0,rand(-.045,.045)))
   leaf(p,angle,rand(.33,.69),rand(-.4,.98),palette[rng.randrange(0 if k<3 else 1,6)])
  q=at
  if k<2 or rng.random()<.29:continue
  # Pendant sprays, with shorter leaves toward the tip.
  end=at+V((cos(a)*.16,sin(a)*.21,-rand(.48,2.35)))
  pole(at,end,.021,.005,wood,4)
  for l in range(22):
   v=l/22
   leaf(at.lerp(end,v),l*2.4,rand(.19,.39)*(1-.54*v),rand(.45,1.74),palette[rng.randrange(2,6)])
vine=finish('SaffronBower',2)
bpy.ops.export_scene.gltf(filepath=str(root/'art/world/vespers.glb'),export_format='GLB',export_meshopt_compression_enable=True,export_vertex_color='NAME',export_vertex_color_name='Tint',export_all_vertex_colors=False,export_animations=False)
for m in mats:
 nt=m.node_tree
 n=nt.nodes.new('ShaderNodeVertexColor');n.layer_name='Tint'
 nt.links.new(n.outputs['Color'],nt.nodes['Principled BSDF'].inputs['Base Color'])
vine.location=(-7,-1,.4)
other=vine.copy()
other.location=(7,-1,.3)
other.rotation_euler.z=pi*.85
scene.collection.objects.link(other)
scene.world=bpy.data.worlds.new('Cloudy dusk')
scene.world.color=(.25,.35,.53)
for xy,power,tone in [((-5,-9,8),3400,(1,.68,.33)),((7,1,4),3800,(.35,.81,1)),((0,-4,-6),570,(1,.43,.17))]:
 bpy.ops.object.light_add(type='AREA',location=xy)
 l=bpy.context.object
 l.data.energy=power;l.data.size=6;l.data.color=tone
 l.rotation_euler=(-l.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(3,-33,-7))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.camera.data.lens=42
scene.view_settings.view_transform='AgX'
scene.render.engine='CYCLES'
scene.cycles.samples=256
scene.cycles.use_adaptive_sampling=True
scene.cycles.adaptive_threshold=.045
scene.cycles.use_denoising=True
scene.cycles.denoiser='OPENIMAGEDENOISE'
scene.render.resolution_x=2560;scene.render.resolution_y=1440
scene.render.resolution_percentage=int(os.environ.get('VESPER_SCALE','100'))
scene.render.filepath=str(root/'previews/vespers-blender.png')
bpy.ops.render.render(write_still=True)
