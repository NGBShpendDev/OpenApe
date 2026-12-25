"""Blender 5.3 background export. Optional -- /path/to/preview.png"""
from pathlib import Path
import sys, bpy, bmesh
from math import sin, cos, pi
from mathutils import Vector, Matrix

root=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
forms=[]

def finish(obj, name, mask, uv):
    mesh=obj.data
    obj.name=mesh.name=name
    mesh.materials.clear()
    while mesh.uv_layers:
        mesh.uv_layers.remove(mesh.uv_layers[0])
    tex=mesh.uv_layers.new()
    for loop in mesh.loops:
        tex.data[loop.index].uv=uv[loop.vertex_index]
    light=mesh.color_attributes.new(name='Light',type='BYTE_COLOR',domain='POINT')
    for c,(v,a) in zip(light.data,mask):
        c.color=(v,v,v,a)
    forms.append(obj)
    print(name, len(mesh.vertices), 'vertices')

# Reuse the smart-topology Meshy originals. Collapse detail at particle
# scale and bake a grazing highlight before stripping normals and materials.
for name,file,faces in [('Aegis','meshy-8a978f9a',430),('Vortex','source/eclipse',650),
                        ('Rime','source/glacier',290),('Flare','source/inferno',430)]:
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.import_scene.gltf(filepath=str(root/'starters'/(file+'.glb')),merge_vertices=True)
    obj=max((o for o in bpy.context.selected_objects if o.type=='MESH'),key=lambda o:len(o.data.vertices))
    bpy.context.view_layer.objects.active=obj
    mesh=obj.data
    mesh.transform(obj.matrix_world)
    obj.parent=None
    obj.matrix_world=Matrix.Identity(4)
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.0001)
    bm.to_mesh(mesh)
    bm.free()
    mod=obj.modifiers.new('LOD','DECIMATE')
    mod.ratio=min(1,faces/len(mesh.polygons))
    bpy.ops.object.modifier_apply(modifier=mod.name)
    mesh=obj.data
    mesh.validate()
    if name=='Rime':
        # Fill the fragile needle between the sculpted lower splinters.
        bm=bmesh.new()
        bm.from_mesh(mesh)
        mid=sum((v.co for v in bm.verts), Vector())/len(bm.verts)
        z0=min(v.co.z for v in bm.verts)
        h=max(v.co.z for v in bm.verts)-z0
        rings=[]
        for z,r,x in [(0,.044,0),(.31,.108,0),(.68,.074,.03),(.99,.002,.07)]:
            ring=[bm.verts.new((mid.x+(x+r*cos(i*pi/3))*h,mid.y+r*sin(i*pi/3)*h,z0+h*z)) for i in range(6)]
            if rings:
                prev=rings[-1]
                for i in range(6):
                    bm.faces.new((prev[i-1],prev[i],ring[i],ring[i-1]))
            rings.append(ring)
        bm.to_mesh(mesh)
        bm.free()
    low=Vector(min(v.co[k] for v in mesh.vertices) for k in range(3))
    high=Vector(max(v.co[k] for v in mesh.vertices) for k in range(3))
    mesh.transform(Matrix.Scale(1/max(high-low),4)@Matrix.Translation(-(high+low)*.5))
    mesh.update()
    mask=[];uv=[]
    for v in mesh.vertices:
        x,y,z=v.co
        light=.19+.81*(1-abs(v.normal.y))**.65
        mask.append((light,.39+.54*light))
        uv.append((.5+(x if name=='Flare' else z),.5+(z if name=='Flare' else x)))
    finish(obj,name,mask,uv)

verts=[];faces=[];mask=[];uv=[]
def stroke(path,width,n=14):
    # Curved cross section with a narrow luminous keel.
    for j in range(n+1):
        t=j/n
        p=Vector(path(t))
        dx,dy,dz=Vector(path(t+.001))-Vector(path(t-.001))
        w=width*(.015+sin(pi*t)**.68)
        side=Vector((-dz,0,dx)).normalized()*w
        for k,(off,value,alpha) in enumerate([(-1,.14,0),(-.22,.47,.48),(0,1,1),(.16,.82,.83),(.54,.3,0)]):
            i=len(verts)
            verts.append(p+side*off-Vector((0,w*value*.35,0)))
            mask.append((value,alpha))
            uv.append((t,k/4))
            if k and j:
                faces.append((i-6,i-5,i,i-1))
def save(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    finish(obj,name,mask,uv)
    verts.clear();faces.clear();mask.clear();uv.clear()

for i in range(3):
    stroke(lambda t:(2*t-1,.25*sin(pi*t)+.1*i,(.34-.1*i)*sin(pi*t)-.18+.09*i*t),[.21,.027,.017][i],22)
save('Shear')
stroke(lambda t:(.09*sin(t*6),-.2*t*t,t),.135)
for s in [-1,1]:
    for j in range(3):
        stroke(lambda t:(.08*sin((j+1)*1.3)+s*(.36-.06*j)*t,.12*s*t-.02*j,.15+j*.21+t*.19+.16*t*t),.057,8)
save('Root')
for i in range(7):
    stroke(lambda t:(t*(1-.087*i),-.31*t*t+.05*i,(.25-.11*i)*t+(.55-.033*i)*t*t),.106-.007*i,13)
save('Wing')
for s in [-1,1]:
    for j in range(2):
        stroke(lambda t:(s*(.4-.054*j)*(1-t**5),-.04*j+.09*sin(t*pi),t*(1-.11*j)),.058 if not j else .022)
    stroke(lambda t:(s*.36*t,-.03,.26+.52*t-.25*t*t),.039)
save('Vault')
for k in range(2):
    stroke(lambda t:((.84+.17*t)*cos(t*4.6),(.84+.17*t)*sin(t*4.6),t+.12*k),.135 if not k else .024,30)
save('Helix')
for sign in [-1,1]:
    pts=[(0,0,0),(.09,.02,.24),(-.06,-.03,.31),(.16,0,.53),(.1,.05,.58),(.44,0,1)]
    for i,(a,b) in enumerate(zip(pts,pts[1:])):
        stroke(lambda t:Vector((sign*a[0],a[1],a[2])).lerp(Vector((sign*b[0],b[1],b[2])),t),.081-.008*i,4)
    stroke(lambda t:(sign*(.14+.36*t),0,.54+.19*t+.046*sin(t*9)),.034,9)
save('Fork')
bpy.ops.object.select_all(action='DESELECT')
for obj in forms: obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(root.parent/'art/combo-forms.glb'),use_selection=True,
    export_format='GLB',export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression',
    export_materials='NONE',export_normals=False,export_vertex_color='ACTIVE',export_all_vertex_colors=True)
if '--' in sys.argv:
    for o in list(bpy.context.scene.objects):
        if o not in forms: o.hide_render=True
    mat=bpy.data.materials.new('Emission');mat.use_nodes=True
    nodes=mat.node_tree.nodes
    light=nodes.new('ShaderNodeEmission')
    rgb=nodes.new('ShaderNodeVertexColor');rgb.layer_name='Light'
    mat.node_tree.links.new(rgb.outputs[0],light.inputs[0])
    mat.node_tree.links.new(rgb.outputs[1],light.inputs[1])
    mat.node_tree.links.new(light.outputs[0],nodes.get('Material Output').inputs[0])
    for i,obj in enumerate(forms):
        obj.data.materials.append(mat)
        obj.location=((i%5-2)*2.45,0,(.95 if i<5 else -1)-(.48 if i>=5 else 0))
        if i==6: obj.location.x-=.44
    bpy.ops.object.camera_add(location=(0,-18,3),rotation=(1.406,0,0))
    scene=bpy.context.scene;scene.camera=bpy.context.object
    scene.camera.data.type='ORTHO';scene.camera.data.ortho_scale=12.4
    scene.render.engine='CYCLES';scene.cycles.samples=3;scene.cycles.use_denoising=False
    scene.render.resolution_x=960;scene.render.resolution_y=368;scene.render.resolution_percentage=100
    scene.render.filepath=sys.argv[sys.argv.index('--')+1]
    bpy.ops.render.render(write_still=True)
