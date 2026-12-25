"""Build the villagers' shared workbench. Run from the project root in a clean background Blender process."""
import bpy
from mathutils import Vector
from math import pi, radians
from pathlib import Path
import random

random.seed(817)
root=Path(__file__).resolve().parent.parent
bpy.ops.wm.read_factory_settings(use_empty=True)
def material(name,rgb,metal=0):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    bsdf=mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value=(*rgb,1.)
    bsdf.inputs['Metallic'].default_value=metal
    bsdf.inputs['Roughness'].default_value=.78-.46*metal
    return mat
wood=material('Weathered cypress',(.19,.078,.032))
edge=material('Tarred oak',(.072,.032,.015))
brass=material('Hand-riveted brass',(.45,.211,.074),.63)
iron=material('Iron pins',(.058,.045,.043),.54)
def box(mat,p,size,b=.01,angles=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p)
    o=bpy.context.object
    o.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.rotation_euler=angles
    bevel=o.modifiers.new('Edge wear','BEVEL')
    bevel.segments=2
    bevel.width=b
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    o.data.materials.append(mat)
    return o
def peg(p,angle):
    bpy.ops.mesh.primitive_cylinder_add(vertices=8,radius=.0175,depth=.018,location=p,rotation=(angle,0,0))
    bpy.context.object.data.materials.append(iron)
for i in [-1,0,1]:
    box(wood,(random.uniform(-.006,.006),i*.226,.699),(1.58,.218,.102),.012)
for s in [-1,1]:
    for f in [-1,1]:
        x,y=.607*s,.209*f
        box(edge,(x,y,.324),(.112,.119,.655),.012,(0,-.093*s,0))
        box(wood,(x,y,.288),(.127,.131,.055),.006)
        box(brass,(x+.021*s,y,.082),(.123,.126,.087),.004,(0,-.093*s,0))
        box(iron,(x+.025*s,y,.044),(.134,.131,.027),.004)
        peg((x,y+.056*f,.294),pi/2)
        box(edge,(.41*s,y,.49),(.075,.081,.45),.009,(0,-.865*s,0))
    box(edge,(.607*s,0,.202),(.099,.55,.092),.009)
    box(wood,(.574*s,0,.594),(.13,.661,.119),.009)
    box(brass,(.69*s,0,.75),(.059,.679,.011),.004)
    for f in [-1,1]:
        box(brass,(.69*s,f*.337,.706),(.059,.016,.098),.003)
        peg((.69*s,.347*f,.692),pi/2)
        peg((.69*s,.233*f,.759),0)
box(edge,(0,0,.194),(1.38,.11,.122),.01)
for f in [-1,1]:box(edge,(0,.206*f,.611),(1.38,.08,.086),.009)
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active=bpy.context.selected_objects[0]
bpy.ops.object.join()
o=bpy.context.object
o.name='Cypress workbench'
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
# Planar grain, packed into a shared procedural UV channel at 1 tile/metre.
uv=o.data.uv_layers.active
for face in o.data.polygons:
    axis=max(range(3),key=lambda k:abs(face.normal[k]))
    for i in face.loop_indices:
        x,y,z=o.data.vertices[o.data.loops[i].vertex_index].co
        uv.data[i].uv=((x if axis!=0 else y)+.53,(z if axis!=2 else y)+.46)
assert min(v.co.z for v in o.data.vertices)>-.013
assert len(o.data.polygons)<6000
bpy.ops.export_scene.gltf(filepath=str(root/'art/story/bench.glb'),export_format='GLB',export_yup=True)
print('Bench',len(o.data.polygons),'faces',tuple(o.dimensions))
