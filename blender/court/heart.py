"""Build Razz's removable clockwork heart, local +Z faces the camera in glTF."""
import bpy, math, os
from math import pi,sin,cos
bpy.ops.wm.read_factory_settings(use_empty=True)
def finish(name,rgb,metal,emission=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*rgb,1)
    p.inputs['Roughness'].default_value=.28
    p.inputs['Metallic'].default_value=metal
    if emission:
        p.inputs['Emission Color'].default_value=(*rgb,1)
        p.inputs['Emission Strength'].default_value=emission
    return m
gold=finish('Parade brass',(1,.49,.12),.73,.19)
black=finish('Oxidised housing',(.067,.039,.11),.81)
ruby=finish('Heartlight',(1,.012,.085),.23,1.7)
def shape(material,bevel=0):
    obj=bpy.context.object
    obj.data.materials.append(material)
    if bevel:
        edge=obj.modifiers.new('Gilded edge','BEVEL')
        edge.segments=2;edge.width=bevel
        bpy.ops.object.modifier_apply(modifier=edge.name)
def disk(radius,depth,mat):
    bpy.ops.mesh.primitive_cylinder_add(vertices=10,radius=radius,depth=depth,rotation=(pi/2,0,0))
    shape(mat,.004)
disk(.123,.062,black)
disk(.097,.078,gold)
disk(.085,.086,black)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=.073)
shape(ruby)
for side in (-1,1):
    bpy.ops.mesh.primitive_torus_add(major_segments=32,minor_segments=8,major_radius=.117,minor_radius=.007,location=(0,side*.027,0),rotation=(pi/2,0,0))
    shape(gold)
for i in range(16):
    a=i*pi/8
    bpy.ops.mesh.primitive_cube_add(size=1,location=(.126*sin(a),0,.126*cos(a)),rotation=(0,a,0))
    bpy.context.object.scale=(.025,.039,.031 if i%4 else .067)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    shape(gold,.003)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.join()
bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
bpy.context.object.name='Ferry heart'
bpy.ops.export_scene.gltf(filepath=os.path.abspath('art/ferry-heart.glb'),export_animations=False)
