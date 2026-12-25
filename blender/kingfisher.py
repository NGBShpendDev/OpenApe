"""Wayfarer's kingfisher plumes and lunar clasps. Run Blender in factory background mode.
Model in game metres, with the same local basis as the hat and cloak sockets.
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
tide=(.024,.26,.253)
blue=(.037,.48,.52)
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
def bezel(x,y,z,w):
    gem(x,y,z,w,w*1.23,.012,bronze,8)
    gem(x,y,z-.007,w*.92,w*1.15,.012,gold,8)
    gem(x,y,z-.012,w*.78,w*.98,.012,ink,8)
    gem(x,y,z-.021,w*.61,w*.91,.013,gold,4)
    gem(x,y,z-.029,w*.46,w*.73,.02,jade,4)
    for i in range(4):
        a=pi/4+i*pi/2
        gem(x+.62*w*sin(a),y+.75*w*cos(a),z-.024,.005,.005,.008,cream,6)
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
# Split vanes bend away from the felt. The shaft forms an unbroken spine.
for j,(dx,dy,dz,width,tone) in enumerate([(.039,.341,.097,.038,tide),(.191,.282,.162,.05,blue),(.264,.122,.176,.036,tide)]):
    def pt(t,u=0):
        w=width*max(0,sin(pi*t**1.24))**.69
        return Vector((.123+dx*t**1.58+u*w,.093+dy*(1-(1-t)**1.52)-.49*u*w,-.143-dz*t-.031*sin(t*pi)+.014*u*u))
    tube([pt(i/20) for i in range(21)],lambda t:.005*(1.05-t),gold)
    for side in (-1,1):
        for i in range(15):
            a=i/17;b=(i+1)/17
            q=min(.998,a+.104);r=min(.999,b+.102)
            f=side*(.63 if i in (4,8,12) else .91)
            strip=[pt(a),pt(q,f),pt(r,side),pt(b)]
            off=len(verts)
            c=cream if i>12 else gold if i==11 else tone if side==1 else tide
            for p,col in zip(strip,[ink,c,c,ink]):
                verts.append(mapped(p));paint.append(col)
            faces.append(tuple(range(off,off+4)))
        tube([pt(.67+i*.02,side*.73) for i in range(16)],.0019,cream,4)
    eye=pt(.71)
    gem(*eye,.015,.022,.009,bronze)
    gem(*(eye+Vector((0,0,-.007))),.009,.014,.011,jade)
bezel(.12,.098,-.139,.048)
bezel(0,.082,-.182,.048)
for s in [-1,1]:
    # Chased fringe anchored to the rear band.
    for k in range(2):
        tube([(s*.165*sin(i/23),.087+.01*k-(.029+.011*k)*sin(pi*i/22),-.195*cos(i/23)) for i in range(23)],.003,gold)
    bezel(s*.134,.083,-.116,.023)
    # Match the asymmetric underside of the felt's second profile ring.
    def brim(a,q):
        r=.25+.11*q
        d=s*a
        r*=1+.027*sin(d*3+.35*(1+q))
        wrinkle=sin(2*d+.2)+.45*cos(3*d)+.15*sin(7*d)
        return (r*sin(d),-.011+.022*q+(.014+.026*q)*wrinkle,r*cos(d))
    for q in (.49,.85):
        tube([brim(pi*i/48,q) for i in range(49)],.0029,gold)
    for j in range(16):
        a=(j+.5)*pi/16
        tube([brim(a+da,q) for da,q in [(0,.47),(.07,.64),(0,.87),(-.07,.64),(0,.47)]],.0027,bronze if j%2 else gold,4)
    for i in range(3):
        a=.42+i*.036
        x,y,z=brim(pi-a,.95)
        length=.052+.036*(i==1)
        tube([(x,y,z),(x,y-length,z)],.0023,gold,4)
        gem(x,y-length,z,.011,.018,.012,jade if i==1 else cream,6)
hat=finish('Kingfisher')
for s in [-1,1]:
    bezel(s*.19,.108,-.156,.058)
    for j in range(3):
        tube([(s*(.19+.078*t),.122+.028*sin(t*pi)-.067*t-.028*j,-.174+.042*t-.014*sin(t*pi)) for t in [i/14 for i in range(15)]],lambda u:.009*(1-u*.92),gold)
    for k in (0,1):
        tube([(s*(.191-.183*t),.102-(.066+.03*k)*sin(t*pi/2),-.18-.038*t) for t in [i/14 for i in range(15)]],.0034,bronze if k else gold)
bezel(0,.036,-.216,.038)
clasps=finish('Moonclasps')
for o in [hat,clasps]:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(root/'art/hero/kingfisher.glb'),use_selection=True,export_format='GLB',
    export_materials='NONE',export_vertex_color='ACTIVE',export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression')
# Contact sheet for the two socket-local parts. Transforms below are preview-only.
clasps.location.z=-.38
m=bpy.data.materials.new('Gilt');m.use_nodes=True
nodes=m.node_tree.nodes;bsdf=nodes.get('Principled BSDF')
bsdf.inputs['Metallic'].default_value=.28
bsdf.inputs['Roughness'].default_value=.41
c=nodes.new('ShaderNodeVertexColor');c.layer_name='Tint'
m.node_tree.links.new(c.outputs['Color'],bsdf.inputs['Base Color'])
for o in [hat,clasps]:o.data.materials.append(m)
scene.render.engine='CYCLES';scene.cycles.samples=5
scene.render.resolution_x=760;scene.render.resolution_y=668;scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Atelier');scene.world.color=(.031,.052,.068)
scene.render.filepath=str(root/'previews/kingfisher.png')
for p,e in [((-.6,1,1.4),65),((1,-.7,.2),32),((.3,.7,-.8),24)]:
    bpy.ops.object.light_add(type='AREA',location=p);o=bpy.context.object
    o.data.energy=e;o.data.size=1.24;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(-.66,2,.14));scene.camera=bpy.context.object
scene.camera.data.type='ORTHO';scene.camera.data.ortho_scale=1.04
scene.camera.rotation_euler=(-scene.camera.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.render.render(write_still=True)
