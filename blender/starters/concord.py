"""Concord effects. Run with Blender -b --factory-startup -P blender/starters/concord.py
-- blender/starters/meshy-8a978f9a.glb [review.png]. Meshy task 01a2aeb3-031c-727f-a64d-384a8a978f9a.
The four swept profiles share UVs so a single filament shader can follow each stroke.
"""
import bpy,bmesh,sys,math
from math import sin,cos,pi
from mathutils import Vector
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=args[0])
shield=bpy.context.object
shield.name='Rampart'
mesh=shield.data
mesh.transform(shield.matrix_world)
shield.parent=None
shield.matrix_world.identity()
shield.location=(0,0,0)
shield.rotation_euler=(0,0,0)
shield.scale=(1,1,1)
for layer in list(mesh.uv_layers):mesh.uv_layers.remove(layer)
mesh.materials.clear()
if mesh.has_custom_normals:bpy.ops.mesh.customdata_custom_splitnormals_clear()
bm=bmesh.new()
bm.from_mesh(mesh)
bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.00002)
bm.normal_update()
bm.to_mesh(mesh)
bm.free()
mesh.update()
bpy.context.view_layer.update()
center=sum((Vector(p) for p in shield.bound_box),Vector())/8
for v in mesh.vertices:v.co-=center
for f in mesh.polygons:f.use_smooth=True
print('Rampart',shield.dimensions[:],len(mesh.vertices),sum(len(f.vertices)-2 for f in mesh.polygons))
# All profiles unit radius, Z up. Cross sections curve back from a sharp
# leading edge. Use independent seam vertices to preserve UV flow.
def shape(name,sections,profile):
    verts=[];faces=[];uv=[]
    for j in range(sections+1):
        t=j/sections
        for k,f in enumerate((0,.19,.52,.86,1)):
            verts.append(profile(t,f))
            uv.append((t,f))
            if j and k:
                b=5*j+k
                faces.append((b-6,b-1,b,b-5))
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    layer=data.uv_layers.new()
    for loop in data.loops:layer.data[loop.index].uv=uv[loop.vertex_index]
    bpy.context.scene.collection.objects.link(bpy.data.objects.new(name,data))
def arc(t,f):
    a=(t-.5)*4.5
    r=1-.26*(1-f)*sin(pi*t)
    return (r*sin(a),-r*cos(a),(.09*sin(f*pi)+.22*(t-.5))*sin(pi*t))
def lens(t,f):
    a=t*2*pi;r=1-.12*(1-f)
    return (r*cos(a),r*sin(a),.12*sin(3*a)+.085*sin(f*pi))
def wave(t,f):
    a=(t-.5)*2.85
    h=sin(pi*t)**.55
    r=1-.26*sin(f*pi)
    return (sin(a)*r,-cos(a)*r,f*h*(.84+.12*cos(7*a)))
def feather(t,f):
    w=(f-.5)*sin(pi*t)**.7
    return (.26*t*t+.38*w,-t,.25*t**3+.06*sin(pi*f)*sin(pi*t))
shape('Crescent',36,arc)
shape('Orbit',44,lens)
shape('Breaker',28,wave)
shape('Pinion',16,feather)
dest=Path(__file__).resolve().parents[2]/'art/dragon/concord.glb'
bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',export_materials='NONE',export_texcoords=True)
if len(args)>1:
    sys.path.insert(0,str(Path(__file__).resolve().parent))
    import studio
    studio.setup().cycles.samples=4
    for i,o in enumerate([shield]+[bpy.data.objects[n] for n in ['Crescent','Orbit','Breaker','Pinion']]):
        o.location.x=(i-2)*2.1
        if i:o.rotation_euler.x=-.48
    studio.render(args[1],(0,0,0),(.08,-1,.48),10.7,1120,255)
