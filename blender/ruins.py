"""Mudtopia | Abbey of the Drowned Sun. Rebuild in background with Blender 5."""
import bpy as b, bmesh, math, random, os, json, sys, time
from math import sin,cos,pi,tau,sqrt,atan2,radians
from mathutils import Vector,Matrix
from pathlib import Path
out=Path(__file__).resolve().parent
dest=out.parent/'art'/'ruins'
dest.mkdir(exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
scene.unit_settings.system='METRIC'
scene.unit_settings.scale_length=1
scene.unit_settings.length_unit='METERS'
scene.render.engine='CYCLES'
scene.cycles.samples=32
scene.cycles.use_denoising=True
scene.render.threads_mode='FIXED'
scene.render.threads=6
scene.render.image_settings.file_format='PNG'
scene.render.resolution_percentage=100
scene.render.resolution_x=1920;scene.render.resolution_y=1152
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.view_settings.exposure=-.32
scene.world=b.data.worlds.new('Storm light • cool fill')
scene.world.use_nodes=True
w=scene.world.node_tree.nodes.get('Background')
w.inputs[0].default_value=(.255,.415,.63,1)
w.inputs[1].default_value=.68
def collection(name):
 c=b.data.collections.new(name);scene.collection.children.link(c);return c
library=collection('01  /  MASONRY  •  2 m KIT')
isle=collection('02  /  ABBEY  •  LINKED INSTANCES')
fen=collection('03  /  FEN  •  STAGE')
light=collection('04  /  LIGHT & LENS')
seed=random.Random(533)
rng=seed.uniform
# Each solid is laid out directly in metres. Welded loops share their internal edges.
V=[];F=[];kit={}
def shell(loops,caps=True):
 off=len(V);n=len(loops[0])
 for loop in loops:V.extend(loop)
 if caps:F.append(tuple(off+i for i in reversed(range(n))))
 for j in range(len(loops)-1):
  for i in range(n):
   a=off+j*n+i;d=off+j*n+(i+1)%n
   F.append((a,d,d+n,a+n))
 if caps:F.append(tuple(off+(len(loops)-1)*n+i for i in range(n)))
def block(x,y,z,X,Y,Z,lean=0,ang=0,jitter=0):
 loops=[]
 for s in (-1,1):
  loop=[]
  for a,d in ((-1,-1),(1,-1),(1,1),(-1,1)):
   u=X*a*.5+rng(-jitter,jitter);v=Y*d*.5+rng(-jitter,jitter)
   loop.append((x+u*cos(ang)-v*sin(ang)+lean*s/2,y+u*sin(ang)+v*cos(ang),z+s*Z/2+rng(-jitter,jitter)))
  loops.append(loop)
 shell(loops)
def drum(x,y,z,profile,n=8,flute=0,ang=pi/8):
 loops=[]
 for h,r in profile:
  loop=[]
  for i in range(n):
   t=tau*i/n+ang;rad=r*(1-flute*(.5+.5*cos(12*t)))
   loop.append((x+rad*cos(t),y+rad*sin(t),h+z))
  loops.append(loop)
 shell(loops)
def pointed(x,y,z,r,stone,depth,side,count=9,limit=1.0,broken=False):
 # Equilateral two-centred lancet. The crown meet is at 60 degrees.
 for i in range(count):
  a=(i+.012)*pi/3/count*limit;d=(i+.985)*pi/3/count*limit
  loops=[]
  for t in (a,d):
   loop=[]
   for dr,dy in ((0,-1),(1,-1),(1,1),(0,1)):
    rad=2*r+stone*dr
    q=t*math.acos(r/rad)/(pi/3)
    loop.append((x+side*(rad*cos(q)-r),y+depth*.5*dy,z+rad*sin(q)))
   loops.append(loop)
  shell(loops)
def finish(name,bevel=.035,segments=1,coll=library):
 mesh=b.data.meshes.new(name+' • mesh');mesh.from_pydata(V,[],F);mesh.update()
 V.clear();F.clear()
 obj=b.data.objects.new(name,mesh);coll.objects.link(obj)
 bm=bmesh.new();bm.from_mesh(mesh)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 if bevel:
  edges=[e for e in bm.edges if e.is_manifold and e.calc_face_angle()>.62]
  bmesh.ops.bevel(bm,geom=edges,offset=bevel,segments=segments,affect='EDGES',clamp_overlap=True)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 bm.to_mesh(mesh);bm.free();mesh.update()
 mesh.calc_loop_triangles()
 print('MESH',name,len(mesh.loop_triangles),flush=True)
 if coll==library:
  kit[name]=obj
  obj.location=(len(kit)*18,250,0)
  obj['module']=name;obj['triangles']=len(mesh.loop_triangles)
 return obj
# Layered voussoirs, rebates, mouldings and damaged springing.
for broken in (False,True):
 for s in (-1,1):
  for j in range(8):
   block(s*(4.49+.035*sin(j)),0,.35+.7*j,.98,1.46,.686,rng(-.035,.035),rng(-.017,.017),.015)
  block(s*4.5,0,.25,1.5,1.94,.48)
  block(s*4.5,0,5.5,1.44,1.78,.34)
  for y in (-.75,.75):drum(s*4.44,y,.42,[(0,.17),(5,.17)],8)
  limit=(.69 if s==-1 else .43) if broken else 1
  pointed(0,0,5.65,4,.91,1.46,s,round(12*limit),limit)
  pointed(0,-.77,5.65,4.12,.21,.18,s,round(7*limit),limit)
  pointed(0,-.77,5.65,4.39,.18,.2,s,round(7*limit),limit)
  if broken:
   for j in range(4):block(s*(4.47-j*.27),0,6.1+j*.65,1.45-j*.15,1.39,.62,.08,.15,.045)
 if not broken:
  block(0,-.06,12.95,.67,1.9,1.31,0,.018,.046)
  drum(0,-1,12.67,[(0,.16),(.47,.25),(.93,.07)],6)
 finish('Broken Arch' if broken else 'High Arch',.026)
# Stone shaft with twelve concave flutes, layered necking and leaves.
drum(0,0,0,[(0,.87),(.19,.87),(.3,.74),(.43,.71),(.46,.77),(.55,.77),(.7,.58)],24)
drum(0,0,0,[(.58,.59),(.78,.59),(1,.565),(2.3,.55),(4.8,.49),(5.21,.49),(5.4,.55)],144,.16,0)
drum(0,0,0,[(5.2,.55),(5.29,.61),(5.43,.61),(5.49,.52),(5.66,.59),(5.88,.79),(5.96,.82),(6.07,.82)],24)
for i in range(12):
 a=tau*i/12
 drum(.57*cos(a),.57*sin(a),5.48,[(0,.055),(.26,.115),(.51,.023)],6)
for z,X in ((0,1.8),(6.06,1.74)):block(0,0,z+.09,X,X,.18)
finish('Fluted Pillar',.013)
for i in range(8):
 r=1.98-i*.125+(.08 if i%3==0 else 0)
 for j in range(4):
  dx=(-1 if j%2 else 1);dy=(-1 if j<2 else 1)
  block(dx*r*.5,dy*r*.5,.09+i*.18,r-.008,r-.008,.178,.006,.003,.004)
block(0,0,1.49,2.36,2.36,.12)
block(0,0,1.6,2.5,2.5,.1)
block(0,0,1.69,2.33,2.33,.08)
finish('Stepped Plinth',.02)
for j in range(9):
 for i in range(7):
  if j>[8,8,7,5,4,2,3][i]:continue
  x=(i-3)*1.16+(j%2)*.32
  block(x,0,.335+.67*j,1.14,1.37,.652,rng(-.03,.03),rng(-.025,.025),.027)
for s in (-1,1):
 for j in range(6 if s<0 else 2):
  block(3*s,-.89,j*.84+.42,1.12-.045*j,.88-.049*j,.83,.03,0,.03)
finish('Crumbled Wall',.042)
# Slab courses, with a few slipped flagstones and chipped corners.
for j in range(4):
 for i in range(4):
  block((i-1.5)*.99,(j-1.5)*.986,.08+rng(-.04,.04),.964,.963,.24,.015,rng(-.032,.032),.032)
finish('Moss Slab',.032,4)
for j in range(7):
 block(rng(-.95,.95),rng(-.75,.75),rng(.07,.25),rng(.25,.81),rng(.23,.53),rng(.14,.5),rng(-.14,.12),rng(-1,1),.05)
finish('Scree',.026)
# The bell tower is built from stackable octagonal stone drums and open arcades.
drum(0,0,0,[(0,5.2),(.43,5.2),(.7,4.85),(10.9,4.72),(11.25,5.15),(11.62,5.15),(11.75,4.92),(12,4.92)])
for i in range(8):
 a=tau*i/8;x=4.89*cos(a);y=4.89*sin(a)
 for j in range(2):
  block(x,y,3+6*j,1.28-.18*j,1.02,5.985,0,a)
 # Lancet tracery recessed between the piers
 start=len(V)
 for s in (-1,1):
  block(1.08*s,-4.49,4.48,.31,.47,5.76)
  pointed(0,-4.49,7.36,.93,.33,.5,s,2)
 block(0,-4.49,1.6,2.6,.53,.34)
 for idx in range(start,len(V)):
  X,Y,Z=V[idx];V[idx]=(X*cos(a)-Y*sin(a),X*sin(a)+Y*cos(a),Z)
finish('Keep Drum',.045)
drum(0,0,0,[(0,5.15),(.44,5.15),(.9,4.84),(4.5,3.2),(12,.79),(14,.46),(20,.048)],8)
for i in range(8):
 a=tau*i/8
 drum(4.8*cos(a),4.8*sin(a),0,[(0,.76),(.7,.76),(.9,.62),(3,.55),(3.35,.76),(3.66,.76),(3.9,.59),(8.8,.024)],8)
finish('Crowned Spire',.026)
drum(0,0,0,[(0,1),(.8,1),(1,.79),(8,.63),(8.2,.89),(8.5,.88),(8.7,.67),(13,.025)],8)
for i in range(4):
 a=i*pi/2
 block(cos(a)*.72,sin(a)*.72,3.25,.61,.57,6.5,0,a)
 drum(cos(a)*.77,sin(a)*.77,6.4,[(0,.42),(.4,.4),(2.47,.02)],6)
finish('Pinnacle',.026,2)
if '--counts' in sys.argv:sys.exit()
def mat(name):
 m=b.data.materials.new(name);m.use_nodes=True
 return m
def node(tree,kind,x,y,label=''):
 n=tree.nodes.new('ShaderNode'+kind);n.location=(x,y);n.label=label
 return n
def plug(nt,source,dest):
 if isinstance(source,b.types.NodeSocket):nt.links.new(source,dest)
 else:dest.default_value=source
def stone():
 m=mat('01  •  Abbey limestone  |  live procedural master')
 m.use_fake_user=True;nt=m.node_tree
 bs=nt.nodes.get('Principled BSDF');bs.location=(1180,280)
 nt.nodes.get('Material Output').location=(1490,280)
 def n(kind,x,y,label=''):return node(nt,kind,x,y,label)
 def mathnode(op,a,c,x,y,tag='',clamp=False):
  t=n('Math',x,y,tag);t.operation=op;t.use_clamp=clamp
  plug(nt,a,t.inputs[0]);plug(nt,c,t.inputs[1]);return t.outputs[0]
 def mix(fac,a,c,x,y,name):
  t=n('MixRGB',x,y,name)
  for i,v in enumerate([fac,a,c]):plug(nt,v,t.inputs[i])
  return t.outputs[0]
 tex=n('TexCoord',-1820,520)
 geo=n('NewGeometry',-1810,110)
 def noise(scale,x,y):
  a=n('TexNoise',x,y,'Spatial scale • '+str(scale))
  a.inputs['Scale'].default_value=scale;a.inputs['Detail'].default_value=5
  a.inputs['Roughness'].default_value=.69
  plug(nt,tex.outputs['Object'],a.inputs['Vector']);return a.outputs[0]
 a=noise(1.42,-1470,750);c=noise(13,-1470,-570);d=noise(73,-1470,-980)
 normal=n('SeparateXYZ',-1460,310,'Upper ledges');plug(nt,geo.outputs['Normal'],normal.inputs[0])
 pos=n('SeparateXYZ',-1460,40,'Local height');plug(nt,tex.outputs['Object'],pos.inputs[0])
 wet=mathnode('MULTIPLY',pos.outputs['Z'],-.57,-1210,50)
 wet=mathnode('ADD',wet,.94,-980,50,'Rising damp',True)
 up=mathnode('MULTIPLY',normal.outputs['Z'],.54,-1180,300)
 moss=mathnode('ADD',up,a,-930,405)
 moss=mathnode('ADD',moss,mathnode('MULTIPLY',wet,.34,-716,84),-510,410)
 moss=mathnode('SUBTRACT',moss,.696,-270,410)
 moss=mathnode('MULTIPLY',moss,3.82,-45,410,'Moss mask',True)
 ao=n('AmbientOcclusion',-264,963,'Crevices • 0.9 m');ao.inputs['Distance'].default_value=.9;ao.samples=8;ao.only_local=True
 ao2=mathnode('POWER',ao.outputs['AO'],1.7,12,968,'Deep occlusion')
 factor=mathnode('MULTIPLY',a,c,-920,805)
 factor=mathnode('MULTIPLY',factor,1.95,-700,805)
 base=mix(factor,(.082,.077,.067,1),(.45,.392,.303,1),-465,771,'Weathered warm grey')
 dark=mix(wet,base,(.068,.078,.067,1),-180,765,'Damp stone')
 green=mix(c,(.024,.037,.019,1),(.154,.167,.054,1),22,173,'Lichen')
 coat=mix(moss,dark,green,314,540,'Limestone and moss')
 albedo=mix(ao2,(.009,.01,.012,1),coat,721,610,'Baked albedo')
 plug(nt,albedo,bs.inputs['Base Color'])
 rough=mathnode('ADD',c,mathnode('MULTIPLY',wet,-.31,60,-245),282,-187,'Dry grain',True)
 rough=mathnode('ADD',.55,mathnode('MULTIPLY',rough,.37,496,-165),711,-146,'0.55 – 0.92')
 plug(nt,rough,bs.inputs['Roughness'])
 bump=None
 for i,(signal,distance) in enumerate([(a,.15),(c,.044),(d,.013)]):
  t=n('Bump',150+i*294,-651,'Chisel grain')
  t.inputs['Strength'].default_value=.53;t.inputs['Distance'].default_value=distance;plug(nt,signal,t.inputs['Height'])
  if bump:plug(nt,bump,t.inputs['Normal'])
  bump=t.outputs[0]
 plug(nt,bump,bs.inputs['Normal'])
 masks=n('CombineColor',969,-291,'R AO  •  G roughness  •  B moss')
 for i,x in enumerate([ao2,rough,moss]):plug(nt,x,masks.inputs[i])
 return m,albedo,masks.outputs[0]
master,albedo,masks=stone()
def select(objects):
 b.ops.object.select_all(action='DESELECT')
 for obj in objects:obj.select_set(True)
 b.context.view_layer.objects.active=objects[0]
def atlas(objects,name,res):
 select(objects)
 for obj in objects:obj.data.materials.append(master)
 b.ops.object.mode_set(mode='EDIT')
 b.ops.mesh.select_all(action='SELECT')
 b.ops.uv.smart_project(angle_limit=radians(62 if name=="Cloister" else 2),island_margin=.00175,margin_method='ADD',rotate_method='AXIS_ALIGNED',area_weight=.2,scale_to_bounds=False)
 b.ops.object.mode_set(mode='OBJECT')
 print('Unwrapped',name,flush=True)
 if '--uv' in sys.argv:
  scene.tool_settings.use_uv_select_sync=True
  b.ops.object.mode_set(mode='EDIT');b.ops.mesh.select_mode(type='FACE');b.ops.mesh.select_all(action='DESELECT')
  b.ops.uv.select_overlap(extend=False)
  b.ops.object.mode_set(mode='OBJECT')
  print('UV result',[(o.name,sum(p.select for p in o.data.polygons)) for o in objects])
  scene.tool_settings.use_uv_select_sync=False
  return
 nt=master.node_tree;nodes=nt.nodes
 bs=nodes.get('Principled BSDF');output=nodes.get('Material Output')
 emit=node(nt,'Emission',1230,780);target=node(nt,'TexImage',1230,-540)
 scene.render.bake.margin=3;scene.cycles.samples=2
 images=[]
 for kind,socket in [('Stone',albedo),('Masks',masks),('Relief',None)]:
  path=out/(name+'_'+kind+'.png')
  if '--reuse' in sys.argv and path.exists():
   im=b.data.images.load(str(path))
   if kind!='Stone':im.colorspace_settings.name='Non-Color'
  else:
   im=b.data.images.new(name+'_'+kind,width=res,height=res,alpha=False)
   if kind!='Stone':im.colorspace_settings.name='Non-Color'
   target.image=im;nodes.active=target
   if socket:
    plug(nt,socket,emit.inputs[0]);plug(nt,emit.outputs[0],output.inputs[0])
   else:plug(nt,bs.outputs[0],output.inputs[0])
   print('BAKING',name,kind,flush=True)
   b.ops.object.bake(type='EMIT' if socket else 'NORMAL',margin=3,margin_type='EXTEND',use_clear=True)
   im.filepath_raw=str(path);im.file_format='PNG';im.save()
  im.pack();images.append(im)
 nodes.remove(emit);nodes.remove(target)
 plug(nt,bs.outputs[0],output.inputs[0])
 m=mat('02  •  '+name+'  |  baked PBR')
 m.use_fake_user=True
 nt=m.node_tree;bs=nt.nodes.get('Principled BSDF')
 for i,im in enumerate(images):
  t=node(nt,'TexImage',-790,440-i*340);t.image=im
  if i==0:plug(nt,t.outputs[0],bs.inputs['Base Color'])
  if i==1:
   split=node(nt,'SeparateColor',-418,120,'R crevice  •  G roughness  •  B moss')
   plug(nt,t.outputs[0],split.inputs[0]);plug(nt,split.outputs[1],bs.inputs['Roughness'])
  if i==2:
   norm=node(nt,'NormalMap',-418,-230);plug(nt,t.outputs[0],norm.inputs[1]);norm.inputs[0].default_value=.85
   plug(nt,norm.outputs[0],bs.inputs['Normal'])
 for obj in objects:obj.data.materials[0]=m
 print('Finished',name,flush=True)
atlas(list(kit.values())[:7],'Cloister',2048)
atlas(list(kit.values())[7:],'Belfry',2048)
if '--bake' in sys.argv or '--uv' in sys.argv:sys.exit()
# Linked placement. Z=0 is water. All architectural anchors are on a 2m grid.
placements=[]
def place(name,x,y,z=0,yaw=0,tilt=0):
 assert x%2==y%2==z%2==0,(x,y,z)
 o=kit[name].copy()
 o.data=kit[name].data
 o.name=name+' • %03d'%len(placements)
 o.location=(x,y,z);o.rotation_euler=(0,radians(tilt),radians(yaw))
 isle.objects.link(o);placements.append(o)
 return o
def pillar(x,y,z=0,tilt=0):
 place('Stepped Plinth',x,y,z)
 place('Fluted Pillar',x,y,z+2,0,tilt)
 # A single thin upper course plugs the 2m vertical grid reveal.
 place('Moss Slab',x,y,z+2)
for s in (-1,1):
 place('Broken Arch',s*10,2,0,0,-s*1.8)
 place('High Arch',s*10,14,0,0,-s*1.2)
 place('Crumbled Wall',s*16,4,0,90,-s*3)
 place('High Arch',s*16,10,0,90)
 place('Broken Arch',s*16,20,0,90)
 place('Stepped Plinth',s*6,-6,0)
 place('Fluted Pillar',s*6,-6,0,0,s*3.4)
 place('Crumbled Wall',s*20,20,-2,12*s)
 place('Crumbled Wall',s*10,30,-2,8*s)
 place('Pinnacle',s*8,36,-2,0,s*5)
 place('High Arch',s*6,64,0,90)
 place('Broken Arch',s*6,74,0,90)
 place('Pinnacle',s*6,68,0)
 place('Crowned Spire',s*14,86,12)
 place('Keep Drum',s*14,86,0)
 for i in range(3):place('Crumbled Wall',s*(6+8*i),80,0,0,s*2)
 for i in range(9):place('Scree',s*seed.choice([4,6,8,10]),i*4-8,0,seed.randint(0,359))
# Sacristy and the taller asymmetric bell tower.
for x,y,stories in [(18,98,2),(28,98,1),(6,94,1),(-4,102,1)]:
 for j in range(stories):place('Keep Drum',x,y,12*j)
 place('Crowned Spire',x,y,12*stories)
for x,y in [(22,96),(14,96),(20,102),(16,102)]:
 place('Pinnacle',x,y,22)
place('High Arch',0,82,0)
place('High Arch',0,46,0)
place('Broken Arch',0,32,-2)
for x,y in [(-40,24),(44,32),(-76,-66),(76,-62),(-112,88),(112,98),(-36,-136),(86,-124)]:
 place('High Arch',x,y,0,180 if y<0 else 0)
 for s in (-1,1):
  place('Crumbled Wall',x+s*8,y+2,0,20*s)
  place('Pinnacle',x+s*6,y,0,0,s*1.8)
for s in (-1,1):
 for x,y in [(26,2),(32,12),(14,52),(38,62),(30,46),(50,-10)]:
  place('Fluted Pillar',s*x,y,-2,0,rng(-16,16))
for y in range(18,44,4):place('Moss Slab',0,y,0)
# Validate that even repeated shapes only reference their original mesh.
assert len({o.data for o in placements})==len(kit)
report={'units':'metres','modules':{n:o['triangles'] for n,o in kit.items()},'instances':len(placements),'linked_meshes':len(set(o.data for o in placements))}
(out/'manifest.json').write_text(json.dumps(report,indent=2))
select(placements)
b.ops.export_scene.gltf(filepath=str(dest/'Abbey.glb'),export_format='GLB',export_image_format='JPEG',export_jpeg_quality=91,export_animations=False,export_extras=True,use_selection=True,export_yup=True)
library.hide_render=True;library.hide_viewport=True
if '--export' in sys.argv:sys.exit()
# Work with real procedural shading in the source file. The packed atlas
# materials stay in the file as fake users for the portable export.
for obj in kit.values():obj.data.materials[0]=master
def simple(name,color,rough=.8):
 m=mat(name);p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough
 return m
def texture(m,a,c,scale,distance):
 nt=m.node_tree;bs=nt.nodes.get('Principled BSDF')
 pos=node(nt,'TexCoord',-1100,100)
 h=node(nt,'TexNoise',-870,170);h.inputs['Scale'].default_value=scale;h.inputs['Detail'].default_value=6.5
 plug(nt,pos.outputs['Object'],h.inputs[0])
 mix=node(nt,'MixRGB',-520,170)
 plug(nt,h.outputs[0],mix.inputs[0]);mix.inputs[1].default_value=(*a,1);mix.inputs[2].default_value=(*c,1)
 plug(nt,mix.outputs[0],bs.inputs[0])
 bump=node(nt,'Bump',-314,-125)
 plug(nt,h.outputs[0],bump.inputs['Height']);bump.inputs['Distance'].default_value=distance;bump.inputs['Strength'].default_value=.62
 plug(nt,bump.outputs[0],bs.inputs['Normal'])
def geometry(label,verts,faces,m,c=fen):
 mesh=b.data.meshes.new(label);mesh.from_pydata(verts,[],faces);mesh.update()
 obj=b.data.objects.new(label,mesh);c.objects.link(obj)
 if m:mesh.materials.append(m)
 return obj
soil=simple('Lowland peat',(.07,.056,.034),.86)
texture(soil,(.011,.008,.006),(.19,.15,.082),2.8,.12)
water=simple('Blackwater',(.018,.057,.058),.23)
texture(water,(.004,.023,.032),(.025,.067,.063),3,.025)
bark=simple('Bog oak',(.046,.029,.018))
texture(bark,(.01,.009,.006),(.16,.127,.085),3.7,.19)
grassmats=[simple('Reed • '+str(i),c) for i,c in enumerate([(.14,.154,.043),(.212,.164,.072),(.049,.081,.042),(.257,.181,.077)])]
def elevation(x,y):
 a=.135*sin(x*.82+y*.45)+.156*cos(x*.51-y*.63)+.053*cos(x*2+y*1.43)+.061*sin(x*1.8-y*.91)
 bank=min(1,max(0,1.5-abs(x+.88*sin(y*.24))*.24))
 a+=1.36*bank*max(.35,min(1,(15-y)*.052))-.57
 a+=1.5*max(0,1-abs(y-84)*.054)*max(0,1-abs(x)/47)
 return a
verts=[];faces=[]
nx,ny=241,301
for j in range(ny):
 for i in range(nx):
  x=i*.5-60;y=j*.5-32
  verts.append((x,y,elevation(x,y)))
  k=j*nx+i
  if i*j:faces.append((k-nx-1,k-nx,k,k-1))
ground=geometry('Sunken pilgrim road',verts,faces,soil)
for p in ground.data.polygons:p.use_smooth=True
geometry('Stillwater',[(-280,-150,0),(280,-150,0),(280,260,0),(-280,260,0)],[(0,1,2,3)],water)
def linked(o,location,rot):
 c=o.copy();c.data=o.data;fen.objects.link(c);c.location=location;c.rotation_euler.z=rot
 return c
# Individual sprays of reeds. Curved cards are double sided, hand tapered at the tips.
sprays=[]
for m in grassmats:
 verts=[];faces=[]
 for i in range(39):
  x=rng(-.44,.44);y=rng(-.4,.4);a=rng(0,tau);h=rng(.21,.94);r=rng(.013,.04);s=rng(.1,.53)
  k=len(verts)
  for u,t in [(-1,0),(1,0),(1,.55),(-1,.55),(0,1)]:
   verts.append((x+s*t*t*cos(a)-u*r*sin(a),y+s*t*t*sin(a)+u*r*cos(a),h*t))
  faces.extend([(k,k+1,k+2,k+3),(k+3,k+2,k+4)])
 o=geometry('Reed fan • 117 tris',verts,faces,m);o.location=(0,0,-16)
 sprays.append(o)
for i in range(1350):
 x=rng(-18,18);y=rng(-19,40);h=elevation(x,y)
 if -0.27<h and abs(x)>(1.52+.73*sin(.3*y)+rng(0,1.6)):
  linked(seed.choice(sprays),(x,y,h-.08),rng(0,tau))
for i in range(46):
 x=rng(-10,10);y=rng(-16,10)
 if abs(x)<2:continue
 o=linked(kit['Scree'],(x,y,elevation(x,y)-.135),rng(0,tau))
# Twisted, leafless crowns cut through the sunset. The branch rings run
# perpendicular to each segment, preserving the round silhouette on the skyline.
def branch(a,d,r,n):
 u=d.normalized();l=u.orthogonal().normalized();v=u.cross(l)
 tip=a+d;mid=a+.55*d+Vector((rng(-1,1),rng(-1,1),rng(-.5,.5)))*d.length*.13
 loops=[]
 for center,radius in [(a,r),(mid,.83*r),(tip,.5*r)]:
  loops.append([tuple(center+(l*cos(i*tau/7)+v*sin(i*tau/7))*radius*rng(.87,1.15)) for i in range(7)])
 shell(loops)
 if n>0:
  for i in range(3 if n>2 else 2):
   off=Vector((rng(-.8,.8),rng(-.8,.8),rng(-.45,.67)))
   vec=(u*.69+off).normalized()*d.length*rng(.48,.91)
   branch(tip,vec,r*.51,n-1)
trees=[]
for j in range(4):
 branch(Vector((0,0,-.7)),Vector((rng(-1,1),rng(-1,1),rng(4,6))),rng(.58,.96),5)
 for i in range(7):
  a=i*tau/7
  branch(Vector((0,0,.8)),Vector((2*cos(a),2*sin(a),-1.36)),.43,1)
 o=finish('Drowned ash '+str(j),0,coll=fen)
 o.data.materials.append(bark);o.location=(0,0,-30);trees.append(o)
for x,y in [(-14,-6),(13,-3),(-11,4),(13,6),(8,22),(-9,30),(-15,38),(16,36),(-27,52),(19,56),(-14,68)]:
 linked(seed.choice(trees),(x,y,elevation(x,y)),rng(0,tau))
for i in range(68):
 x=rng(26,86)*seed.choice([-1,1]);y=rng(10,113)
 linked(seed.choice(trees),(x,y,-.4),rng(0,tau))
# Set dressing on the approach.
for i in range(3):
 for j in range(4):
  x=4*(i-1);y=-16+4*j
  linked(kit['Moss Slab'],(x,y,elevation(x,y)-.164),rng(-.053,.053))
def light_at(name,kind,xyz,energy,color):
 l=b.data.lights.new(name,kind);l.color=color;l.energy=energy
 o=b.data.objects.new(name,l);light.objects.link(o);o.location=xyz;return o
sun=light_at('Vesper  •  15°','SUN',(-9.6,100,26.9),5.8,(1,.78,.49))
sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler()
sun.data.angle=radians(2)
# Bounded moist haze. Outside it the ray immediately reaches the open sky.
block(0,54,30,275,180,88)
mist=finish('Fen haze  •  bounded medium',0,coll=light);mist.display_type='WIRE'
m=mat('Haze • 0.006 m⁻¹');nt=m.node_tree;nt.nodes.remove(nt.nodes.get('Principled BSDF'))
vol=node(nt,'VolumePrincipled',-400,290)
vol.inputs['Density'].default_value=.006;vol.inputs['Anisotropy'].default_value=.55
vol.inputs['Color'].default_value=(.76,.815,.88,1)
plug(nt,vol.outputs[0],nt.nodes.get('Material Output').inputs['Volume']);mist.data.materials.append(m)
# Sky radiance is graded independently from indirect fill.
nt=scene.world.node_tree
def wn(k,x,y):
 a=nt.nodes.new('ShaderNode'+k);a.location=(x,y);return a
sky=wn('TexSky',-820,230);sky.sky_type='NISHITA' if hasattr(sky,'sun_disc') and b.app.version<(5,0,0) else 'MULTIPLE_SCATTERING'
sky.sun_elevation=radians(15);sky.sun_rotation=radians(-5.5)
sky.altitude=250
back=wn('Background',-300,220);back.inputs[1].default_value=.048
# Stretch a procedural cloud bank over the daylight model, keeping its solar disc.
tc=wn('TexCoord',-1780,600)
scale=wn('VectorMath',-1590,600);scale.operation='MULTIPLY'
scale.inputs[1].default_value=(2.8,3,13);plug(nt,tc.outputs['Normal'],scale.inputs[0])
cloud=wn('TexNoise',-1360,600);cloud.inputs['Scale'].default_value=2.15
cloud.inputs['Detail'].default_value=6;cloud.inputs['Roughness'].default_value=.68
plug(nt,scale.outputs[0],cloud.inputs[0])
ramp=wn('ValToRGB',-1090,675)
ramp.color_ramp.elements[0].position=.32;ramp.color_ramp.elements[0].color=(.079,.11,.15,1)
ramp.color_ramp.elements[1].position=.658;ramp.color_ramp.elements[1].color=(1.35,.98,.66,1)
plug(nt,cloud.outputs[0],ramp.inputs[0])
veil=wn('MixRGB',-576,530);veil.blend_type='MULTIPLY';veil.inputs[0].default_value=.91
plug(nt,sky.outputs[0],veil.inputs[1]);plug(nt,ramp.outputs[0],veil.inputs[2])
nt.links.new(veil.outputs[0],back.inputs[0])
path=wn('LightPath',-662,-470);mix=wn('MixShader',-40,0);w.location=(-315,-160)
nt.links.new(path.outputs['Is Camera Ray'],mix.inputs[0]);nt.links.new(w.outputs[0],mix.inputs[1]);nt.links.new(back.outputs[0],mix.inputs[2])
nt.links.new(mix.outputs[0],nt.nodes.get('World Output').inputs[0])
# Faint distant ridge closes the water horizon.
ridge=simple('Distant shale',(.043,.067,.089))
for j in range(2):
 verts=[];faces=[]
 for i in range(220):
  a=tau*i/220;rad=113+25*j+4*sin(a*7)
  h=8+8*j+6*sin(5*a+j)+5*cos(a*14)+rng(-1.8,1.8)
  for elevation_z in (-4,h):
   verts.append((rad*cos(a),rad*sin(a),elevation_z))
  k=i*2;faces.append((k,k+1,(k+3)%440,(k+2)%440))
 geometry('Flood plain • ridge '+str(j),verts,faces,ridge)
# Votive lamps mark the remaining dry path.
flame=mat('Votive glass');p=flame.node_tree.nodes.get('Principled BSDF')
p.inputs['Emission Color'].default_value=(1,.34,.065,1);p.inputs['Emission Strength'].default_value=12
for x,y in [(-3,-6),(3,-6),(-4,4),(4,4),(-4,15),(4,15)]:
 z=max(.04,elevation(x,y))
 drum(x,y,z,[(0,.26),(.2,.24),(.34,.12),(1,.14),(1.14,.34),(1.23,.33)],8)
 o=finish('Brazier',.02,coll=fen);o.data.materials.append(master)
 for j in range(4):
  rings=[]
  for a,r in [(0,.089),(.13,.098),(.33,.048),(.4+j*.067,.004)]:
   rings.append([(x+.088*cos(1.57*j)+r*cos(k*tau/8)+.084*sin(a*15+j)*a,y+.08*sin(1.57*j)+r*sin(k*tau/8),z+1.18+a) for k in range(8)])
  shell(rings)
 o=finish('Fire',0,coll=fen);o.data.materials.append(flame)
 l=light_at('Amber','POINT',(x,y,z+1.58),230,(1,.32,.055));l.data.shadow_soft_size=.52
# Thin, weighted swags of hanging marsh moss below the damp capitals.
for j in range(3):
 verts=[];faces=[]
 for strand in range(23):
  k=len(verts);a=rng(-.38,.38);z=rng(-.08,.04);h=rng(.42,1.96);w=rng(.011,.049)
  start=rng(-.1,.1)
  for i in range(5):
   t=i/4;dx=a+.06*sin(6*t+a*11)+.16*t*t;dy=start-.13*sin(t*3.14)
   for sign in (-1,1):verts.append((dx+sign*w*(1-t*.88),dy+sign*.018,z-h*t))
   if i>0:faces.append((k+2*i-2,k+2*i-1,k+2*i+1,k+2*i))
 o=geometry('Usnea • pendant '+str(j),verts,faces,grassmats[2])
 o.location=(0,0,-10)
 for i in range(36):
  side=seed.choice([-1,1])
  x,y,z=seed.choice([(6,-6,5.94),(5.5,2,5.63),(5.5,14,5.61),(14.5,2,5.66),(14.5,14,5.65),(4.5,46,5.66),(16,4,5.65)])
  if y==-6:x+=.31
  angle=rng(-1.23,1.23)
  linked(o,(side*(x+.86*sin(angle)),y-.92*cos(angle),z+rng(-.08,.09)),angle*side)
cam=b.data.objects.new('Approach • 35 mm',b.data.cameras.new('Abbey camera'));light.objects.link(cam)
cam.data.lens=35;cam.data.clip_end=550
cam.location=(.85,-19,2.48);cam.rotation_euler=(Vector((1.65,10,6.65))-cam.location).to_track_quat('-Z','Y').to_euler();scene.camera=cam
for screen in b.data.screens:
 for a in screen.areas:
  if a.type=='VIEW_3D':
   a.spaces.active.region_3d.view_perspective='CAMERA'
   a.spaces.active.overlay.show_overlays=False
   a.spaces.active.shading.color_type='MATERIAL'
b.ops.object.select_all(action='DESELECT')
b.context.preferences.filepaths.save_version=0
for im in b.data.images:
 if im.packed_file:im.filepath="//"+Path(im.filepath).name
scene.render.filepath='//Abbey.png'
scene.cycles.samples=32
b.ops.wm.save_as_mainfile(filepath=str(out/'Mudtopia.blend'),compress=True)
scene.cycles.samples=32
if '--preview' in sys.argv:
 scene.render.resolution_percentage=55;scene.cycles.samples=3
 scene.render.filepath=str(out/'Study.png')
if '--preview' in sys.argv or '--render' in sys.argv:b.ops.render.render(write_still=True)
