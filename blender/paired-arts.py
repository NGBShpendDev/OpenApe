"""Rebuild the paired combat sculptures and a material study from the game root."""
import bpy, os
from math import cos,sin,pi
from mathutils import Vector as V
bpy.ops.wm.read_factory_settings(use_empty=True)
verts,faces,colors,kit=[],[],[],[]

# Cambered blades with a warm, knife-thin ridge. XY in game, depth along Z.
def ribbon(points, w, bend=0):
    pts=[V((x,0,z)) for x,z in points]
    for i,p in enumerate(pts):
        u=i/(len(pts)-1)
        v=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        across=V((-v.z,0,v.x))
        thick=.002+w*sin(u*pi)**.73
        k=len(verts)
        for side,rise,tint in [(-1,0,.24),(-.16,.7,1),(.16,.7,.87),(1,0,.42)]:
            verts.append(p+across*(side*thick)+V((0,-rise*thick-bend*sin(u*pi),0)))
            colors.append(tint)
        if i:
            for j in range(k,k+3):faces.append((j-4,j-3,j+1,j))

def finish(name,tint):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces);mesh.update()
    assert not mesh.validate()
    light=mesh.color_attributes.new(name='Edge',type='BYTE_COLOR',domain='POINT')
    for i,c in enumerate(colors):light.data[i].color=(c,c,c,1)
    obj=bpy.data.objects.new('Pair_'+name,mesh)
    bpy.context.collection.objects.link(obj)
    kit.append((obj,tint))
    print(name,'triangles',2*len(faces))
    faces.clear();verts.clear();colors.clear()

# Barbed fork, inner current and split prongs.
ribbon([(0,-.6),(-.04,-.32),(.06,-.1),(0,.05),(0,.53)],.059)
for s in [-1,1]:
    ribbon([(0,-.31),(.24*s,-.12),(.15*s,.02),(.32*s,.19),(.29*s,.46)],.044,.036)
ribbon([(.105,.29),(0,.57),(-.105,.29)],.036)
finish('storm',(.11,.75,1))
# Swept, serrated sickle with two trailing veins.
for j in range(3):
    arc=[(-1.41+i*2.82/16) for i in range(17)]
    ribbon([((.60-.065*j)*sin(a),(.55-.11*j)*cos(a)-.18-.03*j) for a in arc], [.088,.019,.011][j],.08)
finish('blood',(1,.066,.172))
# Tall lancet shield with an open central lozenge.
for s in [-1,1]:
    ribbon([(0,-.6),(s*.26,-.28),(s*.28,.21),(s*.17,.3),(0,.57)],.068,.07)
    ribbon([(0,-.36),(.11*s,0),(0,.34)],.051)
    ribbon([(.26*s,-.09),(.41*s,.12),(.38*s,.38)],.036)
finish('iron',(.97,.68,.19))
# A swept wing with five long, individually curved primary feathers.
for i in range(5):
    x=.73-i*.11
    ribbon([(0,0),(.125,.21-i*.045),(.31,.32-i*.105),(x+.088,.39-i*.14),(x+.23,.57-i*.19)],.052,.037*i)
finish('talon',(.29,.94,.77))
# A twisting eclipse with a floating pupil, ring and horns.
for s in [-1,1]:
    ribbon([(.54*sin(a),s*.39*cos(a)+.13*sin(a)) for a in [-1.7+i*3.4/16 for i in range(17)]],.05,.05)
    ribbon([(-.31*s,-.1*s),(0,.105*s),(.32*s,.115*s)],.036)
ribbon([(0,-.55),(-.07,-.15),(0,0),(.07,.15),(0,.55)],.051,.09)
finish('shade',(.77,.23,1))
bpy.ops.export_scene.gltf(filepath=os.path.abspath('art/paired-arts.glb'),export_format='GLB',
 export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_normals=False)
for i,(obj,c) in enumerate(kit):
    obj.location=((i-2)*1.53-(.42 if i==3 else 0),0,0)
    mat=bpy.data.materials.new(obj.name);mat.use_nodes=True
    nodes=mat.node_tree.nodes
    v=nodes.new('ShaderNodeVertexColor');v.layer_name='Edge'
    glow=nodes.new('ShaderNodeEmission');glow.inputs[0].default_value=(*c,1)
    mat.node_tree.links.new(v.outputs[0],glow.inputs[1])
    mat.node_tree.links.new(glow.outputs[0],nodes.get('Material Output').inputs[0])
    obj.data.materials.append(mat)
bpy.ops.object.camera_add(location=(0,-11,0),rotation=(pi/2,0,0))
s=bpy.context.scene;s.camera=bpy.context.object;s.camera.data.type='ORTHO';s.camera.data.ortho_scale=7.8
s.render.engine='CYCLES';s.cycles.samples=3;s.cycles.use_denoising=False
s.render.resolution_x=1200;s.render.resolution_y=256;s.render.resolution_percentage=100
s.render.filepath=os.path.abspath('previews/paired-arts.png')
bpy.ops.render.render(write_still=True)
