"""Blender 5.3. From OpenApe root. Faceted spirits for field arts.
All origins at the center. The game tints the baked ridge light per cast.
"""
import bpy, os
from math import sin, cos, pi
bpy.ops.wm.read_factory_settings(use_empty=True)
verts,faces,shades,parts=[],[],[],[]

def facet(path,peak,depth=.09):
    n=len(verts)
    verts.append((peak[0],-depth,peak[1]))
    shades.append(1)
    for j,(x,z) in enumerate(path):
        verts.append((x,0,z))
        shades.append(.29 if j%2 else .76)
        faces.append((n,n+1+j,n+1+(j+1)%len(path)))

def scale(x,z,rx,rz,angle=0):
    def pt(a,b):return x+a*cos(angle)-b*sin(angle),z+a*sin(angle)+b*cos(angle)
    facet([pt(0,rz),pt(rx,0),pt(0,-rz),pt(-rx,0)],pt(-.2*rx,.12*rz),rx*.6)

def finish(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces);mesh.update()
    assert not mesh.validate()
    light=mesh.color_attributes.new(name='Light',type='BYTE_COLOR',domain='POINT')
    for i,v in enumerate(shades):light.data[i].color=(v,v,v,1)
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    parts.append(obj);verts.clear();faces.clear();shades.clear()

# Split heart with a pointed, suspended drop.
for s in [-1,1]:
    facet([(s*x,z) for x,z in [(.03,.16),(.21,.38),(.42,.28),(.44,.04),(.03,-.33)]],(.23*s,.07))
scale(0,-.41,.065,.095)
finish('vitality')

# Darter with split tail and tapered fins.
facet([(-.33,0),(-.02,.19),(.26,.14),(.5,0),(.18,-.13),(-.09,-.15)],(.21,.024))
for s in [-1,1]:
    facet([(-.21,.015*s),(-.53,.24*s),(-.43,.015*s)],(-.36,.084*s))
    scale(-.13,.21*s,.063,.186,.89*s)
finish('fishing')

scale(0,-.18,.22,.3)
for s in [-1,1]:
    facet([(s*x,z) for x,z in [(.01,-.49),(.34,-.21),(.28,.25),(.12,-.22)]],(.24*s,-.18))
scale(-.06,.22,.13,.34,-.31)
finish('cooking')

scale(0,-.07,.048,.47)
for s in [-1,1]:
    facet([(s*x,z) for x,z in [(.067,.31),(.41,.46),(.51,.18),(.43,-.17),(.07,.09)]],(.3*s,.18))
scale(0,.43,.09,.1)
finish('woodcutting')

for j in [-1,0,1]:
    x=.29*j;z=.34-.11*abs(j)
    facet([(x-.123,z),(x+.123,z),(x+.123,-.25),(x,-.47+.15*abs(j)),(x-.123,-.25)],(x-.04,0))
    scale(x,z+.079,.125,.066)
finish('construction')

for s in [-1,1]:
    for j in range(3):scale(s*(.16-.02*j),j*.2-.21,.078,.236,-s*.83)
scale(0,.353,.093,.18)
scale(0,-.16,.032,.37)
finish('foraging')

facet([(-.33,-.32),(0,.051),(.33,-.32),(.17,-.43),(0,-.37),(-.17,-.43)],(0,-.23))
for s in [-1,1]:
    scale(.132*s,.227,.103,.208,-.2*s)
    scale(.363*s,.065,.082,.17,-.58*s)
finish('taming')

# Three dragon aspects. Fire pinions, frost crystal and eclipse horns.
for s in [-1,1]:
    for j in range(3):
        x=.153+j*.13
        facet([(s*.027,-.35+j*.1),(s*x,.04+j*.11),(s*.55,.35+j*.09),(s*.18,-.22+j*.14)],(s*.17,j*.1-.06))
scale(0,.03,.057,.29)
finish('fire')
for j in range(6):
    a=j*pi/3
    scale(-.32*sin(a),.32*cos(a),.081,.223,a)
    scale(-.258*sin(a+.52),.258*cos(a+.52),.05,.093,a+.52)
scale(0,0,.09,.105)
finish('ice')
for s in [-1,1]:
    facet([(s*x,z) for x,z in [(.014,-.39),(.39,-.15),(.48,.41),(.24,-.065)]],(.32*s,-.14))
    scale(.165*s,-.405,.036,.126,-s*.91)
scale(0,.19,.132,.29)
finish('dark')

bpy.ops.export_scene.gltf(filepath=os.path.abspath('art/branch-insignia.glb'),export_format='GLB',
    export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_normals=False)
mat=bpy.data.materials.new('Preview');mat.use_nodes=True
nodes=mat.node_tree.nodes;attr=nodes.new('ShaderNodeVertexColor');attr.layer_name='Light'
emit=nodes.new('ShaderNodeEmission');emit.inputs[1].default_value=1.55
mat.node_tree.links.new(attr.outputs[0],emit.inputs[0])
mat.node_tree.links.new(emit.outputs[0],nodes.get('Material Output').inputs[0])
for i,o in enumerate(parts):
    o.location=((i%5-2)*1.46,0,.75-i//5*1.45);o.data.materials.append(mat)
bpy.ops.object.camera_add(location=(0,-10,1),rotation=(1.471,0,0))
s=bpy.context.scene;s.camera=bpy.context.object;s.camera.data.type='ORTHO';s.camera.data.ortho_scale=7.4
s.render.engine='CYCLES';s.cycles.samples=2;s.cycles.use_denoising=False
s.render.resolution_x=1080;s.render.resolution_y=450;s.render.resolution_percentage=100
s.render.filepath=os.path.abspath('previews/branch-insignia.png')
bpy.ops.render.render(write_still=True)
