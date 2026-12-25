"""Rebuild the removable harness in rider coordinates. One mesh with baked vertex colours."""
import bpy,math
from mathutils import Vector
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
base=Path(__file__).resolve().parents[2]
leather=(.12,.039,.018)
edge=(.255,.087,.026)
braid=(.043,.011,.007)
gold=(.76,.43,.132)
bronze=(.295,.137,.044)
teal=(.012,.16,.14)
parts=[]
def point(x,y,z):return Vector((x,-z,y))
def finish(tone,bevel=0):
    obj=bpy.context.object
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        m=obj.modifiers.new('Worn edges','BEVEL')
        m.width=bevel;m.segments=1 if bevel<=.002 else 2
        bpy.ops.object.modifier_apply(modifier=m.name)
    for p in obj.data.polygons:p.use_smooth=True
    col=obj.data.color_attributes.new(name='Dye',type='FLOAT_COLOR',domain='POINT')
    for v,c in zip(obj.data.vertices,col.data):
        grain=.89+.11*math.cos(154*v.co.x+86*v.co.z+110*v.co.y)
        c.color=(*[k*grain for k in tone],1)
    parts.append(obj)
def oval(p,r,c):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=8 if r[0]<.03 else 18,ring_count=4 if r[0]<.03 else 8,location=point(*p))
    bpy.context.object.scale=(r[0],r[2],r[1])
    finish(c)
def rod(a,b,r,c,bevel=.004):
    v=point(*b)-point(*a)
    bpy.ops.mesh.primitive_cylinder_add(vertices=10,radius=r,depth=v.length,location=(point(*a)+point(*b))/2)
    bpy.context.object.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    finish(c,bevel)
oval((0,-.137,-.02),(.39,.126,.442),teal)
oval((0,-.098,-.02),(.355,.094,.394),leather)
oval((0,-.022,-.306),(.336,.092,.113),edge)
rod((-.31,.013,-.323),(.31,.013,-.323),.055,braid)
for s in [-1,1]:
    oval((.29*s,-.219,.012),(.092,.214,.294),leather)
    rod((s*.295,-.12,.12),(s*.29,.263,.417),.043,braid)
    rod((s*.241,-.095,.36),(s*.29,.263,.417),.032,bronze)
    rod((s*.29,.21,.365),(s*.29,.252,.405),.051,gold)
    rod((s*.162,.265,.415),(s*.418,.265,.415),.036,leather)
    for j in range(10):
        x=s*(.188+j*.021)
        rod((x,.265,.415),(x+s*.016,.265,.415),.038,edge if j%2 else braid,.002)
    for x in [.18,.402]:
        rod((s*(x-.012),.265,.415),(s*(x+.012),.265,.415),.046,gold)
    oval((s*.418,.265,.415),(.018,.033,.033),teal)
    for x in [.213,.27]:
        rod((s*(x-.012),.013,-.323),(s*(x+.012),.013,-.323),.06,bronze if x<.25 else gold)
    for j in range(6):
        oval((s*.36,-.176,-.14+.054*j),(.012,.012,.012),gold)
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active=parts[0]
bpy.ops.object.join()
bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
o=bpy.context.object;o.name='Reedbound saddle'
mat=bpy.data.materials.new('Waxed hide and brass')
mat.use_nodes=True
shader=mat.node_tree.nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value=.51
shader.inputs['Metallic'].default_value=.27
o.data.materials.append(mat)
bpy.ops.export_scene.gltf(filepath=str(base/'art/hero/reedbound.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_texcoords=False,export_yup=True)
o.data.calc_loop_triangles()
print('Saddle',len(o.data.loop_triangles),'triangles')
