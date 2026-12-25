"""Four frontier houses. Metres, Z up, -Y faces the viewer.
Tint stores the weights of chased metal, vitreous enamel and lit stone.
"""
import sys, bpy, bmesh
from mathutils import Vector as V
from math import pi,tau,sin,cos
from pathlib import Path
root=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(root/'blender/starters'))
import studio
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
gold=(1,0,0);brass=(.44,0,0);edge=(1,.29,0)
ink=(0,.18,0);slate=(0,.43,0);jade=(0,1,0)
gem=(0,.27,.62);heart=(.55,.38,1)
def start():
 global bm,layer
 bm=bmesh.new()
 layer=bm.verts.layers.float_color.new('Tint')
def v(p,c):
 q=bm.verts.new(p);q[layer]=(*c,1)
 return q
def skin(rows):
 for a,b in zip(rows,rows[1:]):
  for j in range(len(a)):
   bm.faces.new([a[j-1],a[j],b[j],b[j-1]])
 for r in [rows[0],rows[-1]]:bm.faces.new(r)
def lathe(rows,n=10,x=0,y=0):
 skin([[v((x+r*cos(a*tau/n),y+r*sin(a*tau/n),z),c) for a in range(n)] for z,r,c in rows])
def rib(line,c,n=6):
 # Width and depth taper independently so the blades catch a sharp edge.
 rings=[]
 for i,(x,y,z,r,d) in enumerate(line):
  u=V(line[min(i+1,len(line)-1)][:3])-V(line[max(0,i-1)][:3])
  side=V((u.z,0,-u.x)).normalized()
  f=side.cross(u).normalized()
  rings.append([v(V((x,y,z))+r*cos(tau*k/n)*side+d*sin(tau*k/n)*f,c if k%2==0 else tuple(a*.73 for a in c)) for k in range(n)])
 skin(rings)
def cut(x,y,z,w,h,d,c=gem):
 rib([(x,y,z-h,.002,.002),(x,y,z-.11*h,w,d),(x,y,z+.21*h,w*.94,d*.87),(x,y,z+h,.002,.002)],c,6)
def rim(x,y,z,r,a,b,w,c,n=24):
 rib([(x+r*sin(t),y,z+r*cos(t),w*(.2 if j in [0,n] else 1),w*.83) for j in range(n+1) for t in [a+(b-a)*j/n]],c,5)
def end(name):
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 bm.normal_update()
 me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free()
 me.color_attributes.active_color=me.color_attributes['Tint']
 assert not me.validate()
 me.update()
 uv=me.uv_layers.new(name='Grain')
 for face in me.polygons:
  axis=max(range(3),key=lambda k:abs(face.normal[k]))
  for i in face.loop_indices:
   p=me.vertices[me.loops[i].vertex_index].co
   uv.data[i].uv=(p[(axis+1)%3],p[(axis+2)%3])
 ob=bpy.data.objects.new(name,me);scene.collection.objects.link(ob)
 print(name,len(me.vertices),'vertices')
 return ob
def beacon(i):
 start()
 lathe([(-.24,.64,ink),(.12,.64,slate),(.16,.59,brass),(.2,.59,edge),(.23,.52,ink),(.34,.50,jade),(.37,.51,gold),(.42,.49,brass),(.51,.38,slate),(1.73,.26,ink),(1.82,.31,brass),(1.87,.32,edge),(1.91,.31,gold),(2.04,.48,slate),(2.07,.49,edge),(2.14,.49,brass),(2.17,.42,gold),(2.28,.23,ink),(2.35,.19,gem)],12)
 for j in range(8):
  a=tau*j/8
  x,y=cos(a),sin(a)
  rib([(.43*x,.43*y,.33,.058,.061),(.367*x,.367*y,.55,.046,.046),(.26*x,.26*y,1.71,.022,.025),(.33*x,.33*y,1.94,.054,.052)],gold,5)
  cut(.34*x,.34*y,.93,.059,.28,.057,gem if j%2==0 else brass)
 lathe([(2.19,.1,gold),(2.64,.21,brass),(2.83,.32,gem),(3.15,.25,heart),(3.58,.018,gem)],7)
 for s in [-1,1]:
  if i==0: # Crucible, nested tongues of hammered brass
   for k in range(3):
    a=k*.125
    rib([(s*.19,.03,2.08,.095,.13),(s*(.41+a),0,2.44+a,.142,.18),(s*(.45+a),0,2.85+2*a,.09,.13),(s*(.31+1.8*a),0,3.22+2*a,.064,.097),(s*(.05+2*a),0,3.81+.28*(1-k),.005,.012)], [edge,jade,gold][k])
   lathe([(2.35,.011,gold),(2.86,.021,gold)],5,.731*s)
   cut(.731*s,0,2.28,.072,.38,.09,gold)
  if i==1: # Star of six, hoarfrost pendants
   for k in range(3):
    a=pi*(k+.5)/3
    rib([(s*r*sin(a),0,2.95+r*cos(a),w,w*.72) for r,w in [(.24,.03),(.55,.103),(.67,.09),(.99,.006)]],edge)
    cut(s*.54*sin(a),-.068,2.95+.54*cos(a),.063,.142,.056)
   rim(0,0,2.95,.61,0,s*pi,.052,jade,16)
   for k in range(3):
    x=s*(.58+k*.13)
    lathe([(2.14-k*.11,.008,gold),(2.95,.013,gold)],5,x)
    cut(x,0,2.13-k*.11,.072,.24,.063,heart)
  if i==2: # Open bell orchid, with arched stamens
   for k in range(3):
    y=(k-1)*.22
    rib([(s*.12,y*.42,2.11,.1,.09),(s*.45,y,2.43,.13,.15),(s*.57,y,2.94,.12,.09),(s*(.62+.19*k),y,3.36-.29*k,.085,.07),(s*(.73+.19*k),y,3.81-.32*k,.008,.01)], [jade,edge,jade][k])
   rib([(s*.19,0,2.22,.032,.03),(s*.85,0,2.49,.023,.022),(s*1.12,0,2.41,.022,.022),(s*1.21,0,2.22,.014,.014)],gold)
   cut(s*1.21,0,2.13,.105,.18,.11)
  if i==3: # Two off-centre crescents, black sun
   rim(0,0,3,.79,s*.49,s*pi,.089,gold)
   rim(s*.19,-.05,3.12,.42,s*.18,s*3.43,.063,jade)
   for k in range(6):
    a=.56+k*.4
    rib([(s*r*sin(a),0,3+r*cos(a),w,w) for r,w in [(.76,.086),(1.22-k*.05,.003)]],edge if k%2 else slate)
   lathe([(2.37,.013,gold),(2.84,.023,gold)],5,.74*s)
   cut(.74*s,0,2.31,.086,.33,.074)
  cut(0,s*.29,2.9,.19,.4,.061,gold)
  cut(0,s*.35,2.9,.112,.245,.055,heart)
 if i==3:cut(0,0,3.94,.102,.34,.1,heart)
 return end(['Crucible','RimeStar','BellOrchid','NightSun'][i])
def crest(name,rows):
 start()
 for s in [-1,1]:
  if name=='Thorn':
   # Narrow fork following the inside of the ram horns.
   rib([(s*.034,-.04,-.137,.021,.025),(s*.135,-.06,.009,.042,.036),(s*.143,-.049,.205,.031,.043),(s*.093,-.015,.364,.011,.017),(s*.038,.016,.462,.002,.003)],gold)
   cut(s*.122,-.11,.084,.028,.092,.021,gem)
   cut(s*.086,-.057,-.145,.034,.123,.027,edge)
  if name=='Icicle':
   for j in range(3):
    a=j*.087
    rib([(s*.06,-.014,-a*.52,.03,.039),(s*(.137+a),.016,.151-a*.76,.068,.056),(s*(.153+1.53*a),.124,.52-a*2.24,.002,.003)],jade if j==1 else edge)
    cut(s*(.14+a),-.027,.14-a*.76,.019,.085,.025,gem)
  for j in range(rows):
   x=.085*j
   rib([(s*.035,-.006,.01-x,.061,.045),(s*(.21-x*.22),.046,.061-x,.083,.041),(s*(.34-x*.23),.10,.167-x*1.7,.05,.032),(s*(.425-x*.24),.16,.39-2.3*x,.003,.004)],gold if j%2==0 else jade)
   rib([(s*.08,-.048,.022-x,.015,.014),(s*.194,-.004,.055-x,.016,.013),(s*(.345-.24*x),.065,.175-x*1.72,.003,.003)],edge)
 cut(0,0,.02,.149,.37,.085,brass)
 cut(0,-.044,.02,.129,.317,.079,edge)
 cut(0,-.09,.02,.096,.245,.068,jade)
 cut(0,-.13,.02,.065,.16,.05,heart)
 return end(name)
objects=[beacon(i) for i in range(4)]
objects.extend([crest('Diadem',2),crest('Aegis',3)])
start()
lathe([(-.13,.039,brass),(-.115,.05,edge),(-.085,.05,jade),(-.068,.053,gold),(-.036,.047,ink),(.015,.061,brass),(.019,.063,edge),(.031,.062,gold),(.052,.042,jade)],12)
for s in [-1,1]:
 for k in range(3):
  a=.033*k
  rib([(s*.026,0,-.11+a,.012,.015),(s*.074,0,-.018+a,.022,.021),(s*(.142-a),0,.063+a,.017,.019),(s*(.186-a),0,.124+1.35*a,.002,.002)],jade if k==1 else edge)
 cut(0,s*.056,-.025,.027,.076,.017,heart)
objects.append(end('QuillGuard'))
start()
for s in [-1,1]:
 rim(0,0,0,.193,s*.18,s*2.96,.009,gold)
 for k in [-1,1]:cut(.077*s,0,.174*k,.013,.031,.016,gem)
 cut(0,0,s*.193,.023,.063,.016,edge)
 cut(0,-.013,s*.193,.014,.037,.012,heart)
objects.append(end('Orrery'))
objects.extend([crest('Thorn',0),crest('Icicle',0)])
bpy.ops.export_scene.gltf(filepath=str(root/'art/world/regalia.glb'),export_format='GLB',export_meshopt_compression_enable=True,export_vertex_color='NAME',export_vertex_color_name='Tint',export_all_vertex_colors=False,export_animations=False)
# Give the relief masks physical materials for the offline proof.
studio.setup()
scene.world.color=(.043,.06,.082)
scene.render.film_transparent=False
scene.cycles.samples=16
for i,o in enumerate(objects):
 if i>=8:o.hide_render=True;continue
 o.location=((i%4-1.5)*2.55,0,0 if i<4 else -1.47)
 if i>=4:o.scale=(2,)*3 if i<6 else (3.7,)*3
 mat=bpy.data.materials.new(o.name);mat.use_nodes=True
 tree=mat.node_tree;bs=tree.nodes['Principled BSDF']
 bs.inputs['Metallic'].default_value=.62
 bs.inputs['Roughness'].default_value=.325
 attr=tree.nodes.new('ShaderNodeVertexColor');attr.layer_name='Tint'
 col=V([(.91,.12,.018),(.16,.62,.99),(.034,.82,.52),(.48,.13,.93)][i%4])
 for vtx in o.data.color_attributes['Tint'].data:
  a,b,c,_=vtx.color
  vtx.color=(*(V((.98,.55,.17))*a+col*(b*.4+c)),1)
 tree.links.new(attr.outputs[0],bs.inputs['Base Color'])
 tree.links.new(attr.outputs[0],bs.inputs['Emission Color'])
 bs.inputs['Emission Strength'].default_value=.24
 o.data.materials.append(mat)
studio.render(root/'previews/regalia-blender.png',(0,0,1),(.15,-1,.21),10.95,1440,924)
