"""Wayfarer's moonwood fittings and spectacles. Run Blender in factory background mode.
Model in game metres, with the same local basis as the head and staff sockets.
"""
from pathlib import Path
import bpy,bmesh
from math import sin,cos,pi,tau
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
gold=(.94,.575,.194)
bronze=(.34,.143,.038)
ink=(.014,.051,.053)
cream=(.98,.773,.425)
jade=(.16,.98,.82)
verts=[];faces=[];paint=[]
def mapped(p):
    x,y,z=p
    return (x,-z,y)
def tube(path,radius,tint,n=5):
    off=len(verts)
    for i,pt in enumerate(path):
        tangent=(Vector(path[min(i+1,len(path)-1)])-Vector(path[max(0,i-1)])).normalized()
        u=tangent.cross(Vector((0,0,1))).normalized()
        if not u.length:u=Vector((1,0,0))
        v=tangent.cross(u)
        r=radius(i/(len(path)-1)) if callable(radius) else radius
        for k in range(n):
            a=tau*k/n
            verts.append(mapped(Vector(pt)+r*(u*cos(a)+v*sin(a))))
            paint.append(tint)
            if i:
                b=off+(i-1)*n
                l=b+k;h=b+(k+1)%n
                faces.append((l,h,h+n,l+n))
def gem(x,y,z,w,h,d,m,n=8):
    off=len(verts)
    for j,(a,r) in enumerate([(0,.8),(-.38,1),(-1,.51)]):
        for k in range(n):
            verts.append(mapped((x+w*r*sin(tau*k/n),y+h*r*cos(tau*k/n),z+d*a)))
            paint.append(m)
            if j:
                b=off+(j-1)*n
                l=b+k;i=b+(k+1)%n
                faces.append((l,i,i+n,l+n))
    faces.append(tuple(range(off,off+n)))
    faces.append(tuple(range(off+n*2,off+n*3)))
def finish(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces);mesh.update()
    assert not mesh.validate()
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
    attr=mesh.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
    for i,col in enumerate(paint):attr.data[i].color=(*col,1)
    ob=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active=ob;ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.08,island_margin=.001)
    bpy.ops.object.mode_set(mode='OBJECT')
    ob.select_set(False)
    verts.clear();faces.clear();paint.clear()
    print(name,tuple(round(n,3) for n in ob.dimensions),sum(len(p.vertices)-2 for p in mesh.polygons),'triangles')
    return ob
# Use the user's original head and stave to fit every attachment.
for src in ('ape','staff'):
    bpy.ops.import_scene.gltf(filepath=str(root/('art/hero/'+src+'.glb')))
arm=next(o for o in scene.objects if o.type=='ARMATURE')
head=arm.matrix_world@arm.data.bones['head'].head_local
for o in scene.objects:
    o.select_set(False)
    o.hide_render='Fishermans' in o.name
# Brow wire follows the existing red heart frames, with a tiny star bridge.
brow=[(0,.194,.18),(.005,.197,.181),(.012,.207,.18),(.017,.211,.18),(.022,.213,.179),
      (.029,.2139,.178),(.034,.213,.177),(.04,.211,.176),(.049,.206,.175),(.057,.208,.174),
      (.066,.212,.173),(.072,.213,.172),(.079,.213,.171),(.085,.211,.169),(.09,.207,.167)]
for s in (-1,1):
    tube([(x*s,y,z) for x,y,z in brow],.0016,gold,6)
    tube([(s*.083,.211,.166),(s*.092,.212,.144),(s*.1,.207,.092),(s*.102,.2,.047)],.002,bronze)
    for x,y,z in [(.084,.209,.17),(.09,.208,.16)]:
        gem(x*s,y,z,.004,.004,-.003,cream,6)
gem(0,.191,.18,.006,.008,-.003,gold,4)
gem(0,.191,.182,.003,.004,-.003,jade,4)
# Backing stud goes through the ear's lower ridge.
gem(.146,.127,.013,.011,.011,-.035,bronze)
gem(.146,.127,.046,.0085,.0085,-.005,gold)
gem(.146,.127,.051,.005,.005,-.004,jade)
brow=finish('Reedwire')
# Drop pivot is the stud centre, in head coordinates.
tube([(.014*sin(i*tau/18),.014*(cos(i*tau/18)-1),.004*sin(i*tau/18)) for i in range(19)],.0024,gold,7)
gem(0,-.029,0,.007,.006,.005,bronze)
for s in (-1,1):
    tube([(0,-.03,0),(s*.01,-.046,0),(0,-.068,0)],.0017,gold)
gem(0,-.046,.003,.007,.013,.008,jade,6)
drop=finish('Teardrop')
# Hand-wrapped leather and burnished metal, local to the moonwood GLB.
def shaft(y,r,a,x=.027):
    return x+r*sin(a),y,r*cos(a)
def bands(rows,col,n=24,x=.027):
    start=len(verts)
    for i,(y,r) in enumerate(rows):
        for j in range(n):
            verts.append(mapped(shaft(y,r,tau*j/n,x)))
            paint.append(col)
            if i:
                a=start+(i-1)*n+j;b=start+(i-1)*n+(j+1)%n
                faces.append((a,b,b+n,a+n))
def lip(y,r,w=.021,x=.027):
    bands([(y-w,r-.009),(y-w*.7,r),(y+.7*w,r),(y+w,r-.009)],bronze,x=x)
    for s in [-1,1]:
        h=y+w*.49*s
        bands([(h-.004,r),(h-.0015,r+.002),(h+.0015,r+.002),(h+.004,r)],gold,x=x)
bands([(-.314,.027),(-.286,.034),(.075,.034),(.097,.027)],(.065,.021,.011))
tube([shaft(-.282+i*.002,.034,i*tau/16) for i in range(177)],.00235,(.185,.073,.035),4)
for y in [-.303,.083,-.788]:lip(y,.039)
lip(.49,.054,.026,.032)
lip(.718,.067,.045,.025)
for j in range(10):
    a=j*tau/10
    tube([shaft(.718+h,.069,a+b,.025) for h,b in [(-.026,0),(0,.27),(.026,0),(0,-.27),(-.026,0)]],.003,gold,4)
# Gold handguard and a cut crystal at the foot of the crescent.
for s in (-1,1):
    for j in range(3):
        h=.855-.045*j
        tube([(.021,h,s*.066),(-.033,h+.032,s*.052),(-.066,h+.063,s*.018)],.006,gold)
        tube([(.021,h,s*.066),(.08,h+.032,s*.047),(.116,h+.055,s*.009)],.006,gold)
    gem(.021,.872,s*.054,.044,.058,-s*.011,bronze,4)
    gem(.021,.872,s*.061,.038,.051,-s*.012,gold,4)
    gem(.021,.872,s*.068,.029,.043,-s*.013,ink,4)
    gem(.021,.872,s*.078,.018,.029,-s*.014,jade,4)
# Gilt fire scale at the ferrule.
bands([(-.993,.002),(-.934,.034),(-.873,.038),(-.852,.026)],bronze)
lip(-.881,.04)
stave=finish('MoonwoodFerrules')
for o in [brow,drop,stave]:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(root/'art/hero/moonwood.glb'),use_selection=True,export_format='GLB',
    export_materials='NONE',export_vertex_color='ACTIVE',export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression')
brow.location=head
drop.location=head+Vector(mapped((.146,.127,.05)))
m=bpy.data.materials.new('Burnished silver');m.use_nodes=True
bsdf=m.node_tree.nodes.get('Principled BSDF')
bsdf.inputs['Metallic'].default_value=.53;bsdf.inputs['Roughness'].default_value=.39
c=m.node_tree.nodes.new('ShaderNodeVertexColor');c.layer_name='Tint'
m.node_tree.links.new(c.outputs['Color'],bsdf.inputs['Base Color'])
for o in [stave,drop,brow]:o.data.materials.append(m)
scene.render.engine='CYCLES';scene.cycles.samples=7
scene.render.resolution_x=824;scene.render.resolution_y=656;scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Atelier');scene.world.color=(.071,.089,.097)
scene.render.filepath=str(root/'previews/moonwood.png')
for delta,e in [((.7,-1,.7),50),((-.5,-.5,.5),24),((-.4,.7,.3),39)]:
    bpy.ops.object.light_add(type='AREA',location=head+Vector(delta));o=bpy.context.object
    o.data.energy=e;o.data.size=.62;o.rotation_euler=(-Vector(delta)).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=head+Vector((.37,-1.5,.19)));scene.camera=bpy.context.object
scene.camera.data.type='ORTHO';scene.camera.data.ortho_scale=.55
scene.camera.rotation_euler=(head+Vector((0,0,.108))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.render.render(write_still=True)
for o in list(scene.objects):
    if o.type=='MESH':o.hide_render=o.name!='moonwood_stave' and o!=stave
    if o.type=='LIGHT':
        o.location.z-=1.15
        o.data.energy*=1.2
scene.camera.location=Vector((.32,-3,.52))
scene.camera.rotation_euler=(Vector((.0,0,.52))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.camera.data.ortho_scale=1.98
scene.render.resolution_x=440;scene.render.resolution_y=1040
scene.render.filepath=str(root/'previews/moonwood-staff.png')
bpy.ops.render.render(write_still=True)
