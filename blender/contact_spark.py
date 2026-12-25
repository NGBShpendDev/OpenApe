"""Build the small hot fragment shared by hit reactions.
Blender -b -t 2 --factory-startup -P blender/contact_spark.py -- /tmp/spark.png
Meshy inferno 01a2ac59-e5ee-7461-a0df-83027239b78e, long axis X.
Cut the sculpt across the flight axis and loft its profile at particle scale.
"""
import bpy, math, sys
from pathlib import Path
from mathutils import Vector
base=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(base/'starters/source/inferno.glb'),merge_vertices=True)
source=next(o for o in bpy.context.scene.objects if o.type=='MESH')
original=[source.matrix_world@v.co for v in source.data.vertices]
lo=min(v.x for v in original)
span=max(v.x for v in original)-lo
edges=[(original[e.vertices[0]],original[e.vertices[1]]) for e in source.data.edges]
bpy.data.objects.remove(source,do_unlink=True)
def slice_at(u):
    x=lo+span*u
    points=[a.lerp(b,(x-a.x)/(b.x-a.x)) for a,b in edges if min(a.x,b.x)<x<=max(a.x,b.x)]
    return [max(points,key=lambda p:p.y*math.cos(i*math.pi/3)+p.z*math.sin(i*math.pi/3)) for i in range(6)]

# The broad end leads. Preserve the sculpt's asymmetry but taper the tail
# to a fine line and put the highlight just behind the nose.
rings=[slice_at(u) for u in (.04,.16,.3,.45,.58,.7,.81,.92,.99)]
if sum((p-rings[1][0]).length for p in rings[1])>sum((p-rings[-2][0]).length for p in rings[-2]):
    rings.reverse()
verts=[];faces=[];values=[]
for j,ring in enumerate(rings):
    u=j/(len(rings)-1)
    mid=sum(ring,Vector())/6
    size=(.09+u**1.55)*(.085 if j==len(rings)-1 else 1)
    for k,p in enumerate(ring):
        verts.append(((p.y-mid.y)*4.4*size+.36*math.sin(u*math.pi), (p.z-mid.z)*2.3*size,2*u-1))
        values.append((.038+.96*u**1.8)*(.64 if k%2 else 1))
        if j:
            a=6*j+k;b=6*j+(k+1)%6
            faces.append((a-6,b-6,b,a))
mesh=bpy.data.meshes.new('Cinder')
mesh.from_pydata(verts,[],faces);mesh.update()
attr=mesh.color_attributes.new(name='Incandescence',type='BYTE_COLOR',domain='POINT')
for c,v in zip(attr.data,values): c.color=(v,v,v,1)
obj=bpy.data.objects.new('Cinder',mesh)
bpy.context.collection.objects.link(obj)
out=base.parent/'art/contact-spark.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_materials='NONE',
    export_normals=False,export_vertex_color='ACTIVE',export_all_vertex_colors=True)
print(len(faces)*2,'triangles per particle')
if '--' in sys.argv:
    mat=bpy.data.materials.new('Emission');mat.use_nodes=True
    nodes=mat.node_tree.nodes
    light=nodes.new('ShaderNodeEmission');light.inputs[1].default_value=3
    rgb=nodes.new('ShaderNodeVertexColor');rgb.layer_name=attr.name
    mat.node_tree.links.new(rgb.outputs[0],light.inputs[0])
    mat.node_tree.links.new(light.outputs[0],nodes.get('Material Output').inputs[0])
    mesh.materials.append(mat)
    obj.scale=(.12,.12,1)
    for i in range(1,9):
        other=obj.copy();bpy.context.collection.objects.link(other)
        other.rotation_euler=(0,i*math.tau/9,i*.13)
        other.location=other.rotation_euler.to_matrix()@Vector((0,0,1.18))
    obj.location.z=1.18
    bpy.ops.object.camera_add(location=(0,-12,1.5),rotation=(1.446,0,0))
    scene=bpy.context.scene;scene.camera=bpy.context.object
    scene.camera.data.type='ORTHO';scene.camera.data.ortho_scale=5
    scene.render.engine='CYCLES';scene.cycles.samples=2;scene.cycles.use_denoising=False
    scene.render.resolution_x=scene.render.resolution_y=420;scene.render.resolution_percentage=100
    scene.render.filepath=sys.argv[sys.argv.index('--')+1]
    bpy.ops.render.render(write_still=True)
