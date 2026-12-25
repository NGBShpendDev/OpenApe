"""Blender background build. Export rest skeleton before posing for the audit."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from koda_audit import b,src,read,frame,root
from mathutils import Matrix
art=root/'art/koda'
def export(name):
 b.ops.export_scene.gltf(filepath=str(art/(name+'.glb')),export_animations=False,export_yup=True,export_image_format='JPEG',export_image_quality=90,export_apply=True)
read(src)
rig=next(o for o in b.context.scene.objects if o.type=='ARMATURE')
for o in list(b.context.scene.objects):
 if o.type=='MESH' and not o.vertex_groups: b.data.objects.remove(o,do_unlink=True)
for img in b.data.images:
 if img.size[0]>512:
  img.scale(512,512)
  img.pack()
export('7623')
def turn(name,angle,axis):
 bone=rig.pose.bones[name]
 m=rig.matrix_world@bone.matrix
 pivot=Matrix.Translation(m.translation)
 bone.matrix=rig.matrix_world.inverted()@pivot@Matrix.Rotation(angle,4,axis)@pivot.inverted()@m
 b.context.view_layer.update()
for side,s in [('l',1),('r',-1)]:
 turn('upperarm_'+side,s*1.12,'Y')
 turn('upperarm_'+side,-.17,'X')
 turn('lowerarm_'+side,-.55,'X')
turn('head',-.12,'Y')
frame('koda-pose')
from shutil import copyfile
copyfile('/private/tmp/koda-pose0.png',art/'portrait.png')
b.ops.wm.read_factory_settings(use_empty=True)
def material(name,color,metal=0,image=None):
 m=b.data.materials.new(name);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*color,1)
 p.inputs['Metallic'].default_value=metal
 if image:
  n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=b.data.images.load(str(art/image))
  n.image.scale(512,512);n.image.pack()
  m.node_tree.links.new(n.outputs['Color'],p.inputs['Base Color'])
 return m
gold=material('Brass',(.94,.56,.14),.44)
wood=material('Midnight',(.025,.018,.029))
face=material('Packet',(1,1,1),.08,'pack.jpg')
lid=material('Booster',(1,1,1),.06,'chest.jpg')
def box(name,x,y,z,w,d,h,mat,r=.012):
 b.ops.mesh.primitive_cube_add(size=1, location=(x,y,z))
 o=b.context.object;o.name=name;o.dimensions=(w,d,h)
 b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.data.materials.append(mat)
 mod=o.modifiers.new('Edge','BEVEL');mod.width=r;mod.segments=2
 b.ops.object.modifier_apply(modifier=mod.name)
box('Cargo',0,0,.27,.91,.68,.54,wood,.03)
for z in [.06,.43,.54]: box('Binding',0,0,z,.93,.7,.03,gold)
for s in [-1,1]:
 box('Rib',s*.38,0,.26,.036,.706,.48,gold)
box('Hasp',0,-.36,.41,.12,.04,.15,gold)
def panel(name,verts,uv,mat):
 mesh=b.data.meshes.new(name);mesh.from_pydata(verts,[],[(0,1,2,3)])
 layer=mesh.uv_layers.new()
 for loop in mesh.loops: layer.data[loop.index].uv=uv[loop.vertex_index]
 obj=b.data.objects.new(name,mesh);b.context.collection.objects.link(obj);mesh.materials.append(mat)
panel('Cover',[(-.44,-.325,.556),(.44,-.325,.556),(.44,.325,.556),(-.44,.325,.556)],[(0,0),(1,0),(1,1),(0,1)],lid)
for i in [-1,1]:
 x=.19*i
 box('Foil',x,-.16,.805,.307,.039,.494,wood)
 panel('Pack',[(x-.15,-.181,.56),(x+.15,-.181,.56),(x+.15,-.181,1.05),(x-.15,-.181,1.05)],[(.168,.069),(.832,.069),(.832,.928),(.168,.928)],face)
# Batch the immobile pieces by material.
b.ops.object.select_all(action='SELECT')
b.ops.object.join()
export('cargo')
frame('koda-cargo')
