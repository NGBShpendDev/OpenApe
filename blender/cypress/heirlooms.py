"""Fit the generated guardian and brocade to the Cypress Rise furniture system."""
import bpy, math, sys
from mathutils import Vector
from pathlib import Path
from math import pi,cos,sin
folder=Path(__file__).resolve().parent;assets=folder/'heirlooms';out=folder.parents[1]/'art/home'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=str(assets/'meshy-f0fc55bd.glb'))
guard=next(o for o in sc.objects if o.type=='MESH')
guard.name='Guardian';guard.data.name='Patinated bronze'
# The Meshy asset is centered. Stand it on the floor, facing the viewer.
for v in guard.data.vertices:v.co*=2.23
for v in guard.data.vertices:v.co.z+=.8781
for poly in guard.data.polygons:poly.use_smooth=True
for img in bpy.data.images:
 if img.size[0]>1024:img.scale(1024,1024);img.pack()
print('GUARDIAN triangles',len(guard.data.polygons),'images',[(m.name,list(m.size)) for m in bpy.data.images])
def material(name,color):
 mat=bpy.data.materials.new(name);mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=.54
 return mat
cloth=material('River silk',(1,1,1));cloth.use_backface_culling=False
nt=cloth.node_tree;bs=nt.nodes.get('Principled BSDF')
tex=nt.nodes.new('ShaderNodeTexImage');im=tex.image=bpy.data.images.load(str(assets/'river-sun.png'))
im.scale(1024,1536);im.pack()
nt.links.new(tex.outputs[0],bs.inputs['Base Color']);bs.inputs['Roughness'].default_value=.81
# UV mapped fabric, with a softer scallop at the lower hem.
w=60;h=55;verts=[];faces=[];uv=[]
for j in range(h+1):
 for i in range(w+1):
  u=i/w;v=j/h
  verts.append(((u-.5)*1.78,.054*sin(u*pi*8+.55*v)+.013*cos(u*pi*16)-.065*sin(v*pi),.176+v*2.64-.087*sin(pi*u)**2-.031*cos(u*pi*8)*(1-v)))
  uv.append((u,v))
  if j and i:
   k=j*(w+1)+i;faces.append((k-w-2,k-w-1,k,k-1))
mesh=bpy.data.meshes.new('Embroidered damask');mesh.from_pydata(verts,[],faces);mesh.update()
mesh.materials.append(cloth);layer=mesh.uv_layers.new(name='Silk')
layer.uv.foreach_set('vector',[c for l in mesh.loops for c in uv[l.vertex_index]])
for p in mesh.polygons:p.use_smooth=True
silk=bpy.data.objects.new('Silk',mesh);sc.collection.objects.link(silk)
gold=material('Brushed brass',(.84,.44,.105));gold.node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value=.52
pieces=[]
def rod(loc,a,b,h,angle=0):
 bpy.ops.mesh.primitive_cone_add(vertices=20,radius1=a,radius2=b,depth=h,location=loc,rotation=(0,angle,0))
 o=bpy.context.object;o.data.materials.append(gold);pieces.append(o)
rod((0,0,2.83),.038,.038,2.02,pi/2)
for s in [-1,1]:
 rod((s*.927,0,2.83),.067,.067,.081,pi/2)
 rod((s*1.1,0,2.83),.094,.002,.19,s*pi/2)
 for y in [.31,.59]:
  rod((s*y,.03,2.835),.036,.036,.216)
for i in range(32):
 x=(i/31-.5)*1.73
 z=.145-.087*cos(x*pi/1.78)**2-.031*cos((x/1.78+.5)*8*pi)
 rod((x,.051*sin((x/1.78+.5)*8*pi),z),.023,.011,.11)
bpy.ops.object.select_all(action='DESELECT')
for o in pieces:o.select_set(True)
bpy.context.view_layer.objects.active=pieces[0];bpy.ops.object.join();trim=bpy.context.object;trim.name='Hem'
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
for name,items in [('Guardian',[guard]),('Silk',[silk,trim])]:
 bpy.ops.object.select_all(action='DESELECT')
 for o in items:o.select_set(True)
 bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression',export_image_format='JPEG',export_jpeg_quality=92,use_selection=True,export_yup=True,export_animations=False)
def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
sc.world=bpy.data.worlds.new('Dusk');sc.world.color=(.42,.52,.63)
for xyz,power,width,color in [((-3,-4,6),620,4,(1,.87,.62)),((4,1,4),840,3,(.65,.85,1)),((0,3,5),350,2,(1,.58,.33))]:
 bpy.ops.object.light_add(type='AREA',location=xyz)
 ob=bpy.context.object;ob.data.energy=power;ob.data.size=width;ob.data.color=color;aim(ob,(0,0,1))
bpy.ops.object.camera_add(location=(2.5,-9,3.65))
cam=sc.camera=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=5.2;aim(cam,(0,0,1.38))
sc.render.engine='CYCLES';sc.cycles.samples=8;sc.cycles.use_denoising=True
sc.render.resolution_x=1280;sc.render.resolution_y=900;sc.render.resolution_percentage=100
sc.view_settings.look='AgX - Medium High Contrast'
guard.location.x=-1.1;silk.location.x=trim.location.x=1.21
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Heirlooms.blend'),compress=True)
sc.render.filepath='/private/tmp/heirlooms.png';bpy.ops.render.render(write_still=True)
guard.location.x=silk.location.x=trim.location.x=0
sc.render.film_transparent=True;sc.render.image_settings.file_format='WEBP';sc.render.image_settings.color_mode='RGBA';sc.render.image_settings.quality=92
sc.render.resolution_x=sc.render.resolution_y=256
for name in ['Silk','Guardian']:
 guard.hide_render=name=='Silk';silk.hide_render=trim.hide_render=not guard.hide_render
 cam.data.ortho_scale=2.48 if name=='Guardian' else 3.11;aim(cam,(0,0,.89 if name=='Guardian' else 1.46))
 sc.render.filepath=str(out/('atelier/'+name+'.webp'));bpy.ops.render.render(write_still=True)
