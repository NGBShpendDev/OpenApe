"""Blender background script. Run from OpenApe. Local +Z maps to game up."""
import bpy, math, os
from math import cos, sin, pi
from mathutils import Vector as V
bpy.ops.wm.read_factory_settings(use_empty=True)
verts, faces, values = [], [], []
def blade(start, middle, end, w, depth=.06, brightness=1):
    # Ridged lancet with a recessed base and an offset spine
    a,b,c=map(V,(start,middle,end))
    side=V((c.z-a.z,0,a.x-c.x)).normalized()*w
    i=len(verts)
    verts.extend((a,b-side,b+V((0,-depth,0)),b+side,c,b+V((0,depth,0))))
    values.extend((.18,.5,.96,.33,1,.73)[j]*brightness for j in range(6))
    for tri in ((0,1,2),(0,2,3),(1,4,2),(2,4,3),(0,5,1),(0,3,5),(1,5,4),(5,3,4)):
        faces.append(tuple(i+x for x in tri))
def finish(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    colors=mesh.color_attributes.new(name='Light',type='BYTE_COLOR',domain='POINT')
    for i,v in enumerate(values):colors.data[i].color=(v,v,v,1)
    o=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(o)
    verts.clear();faces.clear();values.clear()
    return o
# Separate layers fold like a hand fan, with a distinct trailing edge.
for layer,n in enumerate((10,7,5)):
    for j in range(n):
        u=j/(n-1)
        y=.19*layer+.18*u
        scale=1-.23*layer
        blade((.04,y,.12),((1.43-.65*u)*scale,y+.35,(1.05-1.28*u)*scale),
              ((3.9-2.83*u**1.6)*scale,y+.85,(2.47-3.5*u)*scale),.152-.023*layer,.07)
wing=finish('Pinions')
for sign in (-1,1):
    x=sign*.95
    for k in (1,.83):
        blade((x*k,0,0),(x*k,0,1.15),(x*k,0,3.58*k),.046)
        for j in range(8):
            def arc(t):return (x*(1-t*t)*k,0,(2.84+1.27*t)*k)
            blade(arc(j/8),arc((j+.5)/8),arc((j+1)/8),.052)
    blade((x,0,2.77),(x,0,3.48),(x,0,4.23),.135)
blade((0,0,2.25),(0,0,3.15),(0,0,4.86),.185)
arch=finish('Lancet')
for j in range(16):
    t=j*pi/8
    def ray(r):return (r*cos(t),0,r*sin(t))
    blade(ray(.59),ray(1.02),ray(1.25 if j%2 else 1.86 if j%4 else 2.4),.108)
    blade(ray(.1),ray(.49),ray(.86),.046)
star=finish('Diadem')
for j in range(9):
    u=2*pi*j/9
    h=1.7+.56*sin(j*3.7)
    blade((.34*cos(u),.34*sin(u),-.42),(.86*cos(u),.86*sin(u),.76),
          (1.45*cos(u),1.45*sin(u),h),.144,.17)
blade((0,0,-.5),(0,0,.93),(0,0,3.4),.49,.46)
spire=finish('Spire')
bpy.ops.export_scene.gltf(filepath=os.path.abspath('art/combat-forms.glb'),export_format='GLB',
    export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_normals=False)
# Contact sheet with a simple emissive preview of the exported light masks.
mat=bpy.data.materials.new('Moonlight')
mat.use_nodes=True
nodes=mat.node_tree.nodes
attr=nodes.new('ShaderNodeVertexColor');attr.layer_name='Light'
emit=nodes.new('ShaderNodeEmission')
mat.node_tree.links.new(attr.outputs[0],emit.inputs[0])
mat.node_tree.links.new(emit.outputs[0],nodes.get('Material Output').inputs[0])
for o,x,z in ((wing,-7,-.5),(arch,-1.8,-2.4),(star,2.1,0),(spire,6,-1.65)):
    o.location=(x,0,z);o.data.materials.append(mat)
bpy.ops.object.camera_add(location=(0,-14,0),rotation=(pi/2,0,0))
s=bpy.context.scene;s.camera=bpy.context.object;s.camera.data.type='ORTHO';s.camera.data.ortho_scale=16
s.render.engine='CYCLES';s.cycles.samples=1;s.cycles.use_denoising=False
s.render.resolution_x=880;s.render.resolution_y=330;s.render.resolution_percentage=100
s.render.filepath='/private/tmp/combat-forms.png'
bpy.ops.render.render(write_still=True)
