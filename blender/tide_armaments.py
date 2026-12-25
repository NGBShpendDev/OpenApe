"""Joint-local armaments. Blender -b --factory-startup -P blender/tide_armaments.py"""
import bpy,bmesh
from pathlib import Path
from math import pi,sin,cos,tau
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root/'art/hero/ape.glb'))
arm=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
def joint(name):
    p=arm.matrix_world@arm.data.bones[name].head_local
    return Vector((p.x,p.z,-p.y))
def frame(p):return (p[0],-p[2],p[1])
for ob in bpy.context.scene.objects:ob.select_set(False)
# Per-vertex alloy, enamel, gemstone. Each attachment is one draw.
gold,brass,cloth,ink,gem=range(5)
palette=[(1,0,0,1),(.37,0,0,1),(0,1,0,1),(0,.2,0,1),(0,0,1,1)]
verts=[];faces=[];colors=[];kit=[]
def solid(v,f,c):
    start=len(verts)
    verts.extend([Vector(p) for p in v])
    colors.extend([palette[c]]*len(v))
    faces.extend([tuple(i+start for i in face) for face in f])
def rows(path,n,c):
    v=sum(path,[]);k=len(v)-n
    solid(v,[(i+j,i+(j+1)%n,i+n+(j+1)%n,i+n+j) for i in range(0,k,n) for j in range(n)]+[tuple(range(n)),tuple(range(k,k+n))],c)
def pipe(p,q,r,s,c,n=8):
    p,q=Vector(p),Vector(q);v=(q-p).normalized();u=v.orthogonal().normalized();w=u.cross(v)
    rows([[center+rad*(cos(i*tau/n)*u+sin(i*tau/n)*w) for i in range(n)] for center,rad in ((p,r),(q,max(.0002,s)))],n,c)
def plate(x,y,z,w,h,d,c,tilt=0):
    solid([(x-w,y,z),(x+tilt,y+h,z),(x+w,y,z),(x-tilt,y-h,z),(x,y,z+d),(x,y,z-d)],[(j,(j+1)%4,k) for j in range(4) for k in (4,5)],c)
def cut(x,y,z,w,h):
    plate(x,y,z,w,h,w*.52,gold)
    plate(x,y,z+w*.34,w*.74,h*.78,w*.54,gem)
def band(x,y,z,w,d,h,c,n=20,fall=0):
    rows([[(x+sin(a)*w,y+t-fall*abs(cos(a)),z+cos(a)*d) for a in [i*tau/n for i in range(n)]] for t in (0,h)],n,c)
def finish(name,bone=None):
    origin=joint(bone) if bone else Vector()
    mesh=bpy.data.meshes.new(name);mesh.from_pydata([frame(v-origin) for v in verts],[],faces)
    bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
    a=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
    for vert,rgba in zip(a.data,colors):vert.color=rgba
    ob=bpy.data.objects.new(name,mesh);bpy.context.scene.collection.objects.link(ob)
    kit.append(ob);verts.clear();faces.clear();colors.clear()
def crest(x,y,z,s,a=1):
    # Forked antlers, bladed ram horns, glacial spires, leaf fans and moon sickles.
    def v(u,h,d=0):return (x+u*s*a,y+h*a,z+d*a)
    if style==0:
        for p,q,r,t in [((0,0),(.077,.073),.04,.026),((.077,.073),(.128,.18),.026,.002),((.075,.075),(.054,.151),.019,.001)]:
            pipe(v(*p),v(*q),r*a,t*a,gold)
    elif style==1:
        pipe(v(0,0),v(.108,.012),.065*a,.045*a,brass)
        pipe(v(.108,.012),v(.16,.128,-.048),.046*a,.024*a,gold)
        pipe(v(.16,.128,-.048),v(.115,.21),.024*a,0,gem)
    elif style in (2,3):
        for i in range(3):
            plate(*v(i*.041,.084-i*.028,-i*.025),.033*a,(.12-i*.016)*a,.032*a,[gem,gold,cloth][i],s*(.03+style*.012*i)*a)
    else:
        for i in range(7):
            p=lambda j:v(.116*sin(pi*j/8),.113*(1-cos(pi*j/8)))
            pipe(p(i),p(i+1),(.039-.005*i)*a,(.034-.005*i)*a,gold)
        plate(*v(.056,.124),.021*a,.051*a,.023*a,gem)
for style,key in enumerate(['reed','pyre','rime','bloom','eclipse']):
    # Helmet, open face and neck guard
    n=24
    rows([[(sin(i*tau/n)*r,h,.052+cos(i*tau/n)*r*1.04) for i in range(n)] for h,r in [(1.922,.187),(1.979,.18),(2.046,.123),(2.086,.044),(2.09,.006)]],n,cloth)
    for h,r,d,c in [(1.905,.191,.021,gold),(1.922,.193,.035,ink),(1.957,.191,.008,gold),(2.042,.129,.009,gold)]:
        band(0,h,.052,r,r*1.04,d,c,24)
    for side in (-1,1):
        crest(side*.157,1.966,.047,side)
        plate(side*.177,1.873,.087,.044,.127,.087,gold,side*.009)
        plate(side*.178,1.867,.108,.033,.102,.078,cloth)
        pipe((side*.147,1.933,.176),(side*.174,1.794,.166),.018,.003,gold)
    for side in (-1,1):
        cut(0,1.96,.052+side*.208,.05,.076)
    for i in range(10):
        a=i*tau/10
        pipe((.177*sin(a),1.965,.052+.185*cos(a)),(.034*sin(a),2.089,.052+.035*cos(a)),.009,.004,gold)
    finish(key+'-helmet','head')
    # Overlaid pectoral and pauldrons above the heron harness
    for i in range(3):
        y=1.292+i*.075
        band(0,y,-.01,.189+i*.012,.183,.076,cloth if i!=1 else ink,20,.045)
        band(0,y,-.01,.194+i*.012,.188,.013,gold,20,.045)
    for s in (-1,1):
        for i in range(3):
            pipe((0,1.27+.075*i,.18),(s*.156,1.365+.066*i,.128),.009,.015,gold)
    cut(0,1.375,.184,.065,.094)
    finish(key+'-chest','spine_05')
    for i in range(2):
        band(.254,1.428+.065*i,-.019,.139-.016*i,.164-.012*i,.077,cloth if i else ink,16,.014)
        band(.254,1.426+.065*i,-.019,.145-.016*i,.168-.012*i,.016,gold,16,.014)
    crest(.296,1.541,-.032,1,.71)
    cut(.26,1.5,.147,.041,.061)
    cut(.26,1.5,-.184,.041,.061)
    for a in [-1,1]:
        for j in range(3):
            plate(.29+j*.038,1.49,.11*a-.018,.023,.058,.012,gold,.021)
    finish(key+'-shoulder','clavicle_l')
    # A layered thigh guard follows the stride, independent of the torso.
    for i in range(3):
        y=.986-.075*i
        plate(.136,y,.115,.113,.136,.037,gold,.018)
        plate(.136,y+.006,.122,.101,.124,.039,ink if i%2 else cloth,.018)
    cut(.135,.899,.156,.04,.064)
    finish(key+'-tasset','thigh_l')
    # Gloves and articulated wrist plates
    for off,r,z in [(.602,.073,.723),(.709,.078,.777)]:
        pipe((off,1.504,-.022),(z,1.504,-.012),r,r-.004,cloth,12)
        pipe((off,1.504,-.022),(off+.015,1.504,-.021),r+.005,r+.004,gold,12)
    plate(.686,1.528,.048,.082,.047,.026,gold)
    cut(.682,1.529,.069,.038,.035)
    finish(key+'-gloves','lowerarm_l')
    for x in (.805,.852,.897):
        band(x,1.468,-.005,.044,.083,.087,ink if x==.805 else cloth,12)
        band(x,1.545,-.005,.045,.086,.015,gold,12)
    cut(.851,1.558,.001,.035,.032)
    finish(key+'-hand','hand_l')
    # Plated sabatons with a raised toe and inset greave
    def toe(h,r,d,z):
        return [(.121+.11*(z+d*cos(a))+r*sin(a)*(1-.20*max(0,cos(a))),h,z+cos(a)*d) for a in (i*tau/18 for i in range(18))]
    rows([toe(.004,.117,.205,.088),toe(.038,.127,.213,.088),toe(.055,.123,.209,.088)],18,brass)
    rows([toe(.041,.129,.215,.088),toe(.056,.125,.211,.088)],18,gold)
    rows([toe(.053,.123,.208,.088),toe(.094,.119,.198,.081),toe(.137,.11,.151,.047),toe(.168,.102,.11,.019)],18,cloth)
    for i in range(3):
        z=.221-.048*i
        for s in (-1,1):
            pipe((.121+.11*z,.122+.019*i,z+.042),(.121+.11*z+.096*s,.085+.009*i,z),.009,.007,gold)
    for h,r,d,c in [(.115,.099,.16,ink),(.145,.105,.017,gold),(.233,.104,.017,gold)]:
        band(.109,h,.001,r,r,d,c,14)
    for s in (-1,1):
        plate(.107+s*.054,.22,.076,.049,.122,.038,gold,s*.03)
        plate(.107+s*.054,.22,.082,.041,.105,.038,cloth,s*.03)
    cut(.11,.23,.115,.044,.078)
    for j in (-1,1):
        for i in range(3):
            plate(.113+j*.102,.176+i*.026,-.026,.013,.043,.051,brass if i==1 else gold)
    finish(key+'-boots','foot_l')
    for slot,r in [('ring',.024),('amulet',.061)]:
        for i in range(20):
            def point(j):return (r*sin(tau*j/20),r*cos(tau*j/20),0)
            pipe(point(i),point(i+1),r*.2,r*.2,gold,6)
        cut(0,r*.94,.01,r*.61,r*.77)
        for s in (-1,1):crest(s*r*.47,r,.005,s,r*2.3)
        finish(key+'-'+slot)
    # Two-hand polearms with the same grip origin and socket as the staves
    pipe((0,-.82,0),(0,.826,0),.026,.032,ink,12)
    for y in [-.806,-.71,-.164,.163,.52,.74,.8]:
        pipe((0,y,0),(0,y+.046,0),.042,.036,gold,12)
    for i in range(12):
        pipe((0,-.14+i*.024,0),(0,-.12+i*.024,0),.032,.029,brass,10)
    plate(0,-.824,0,.044,.073,.046,gold)
    for s in [-1,1]:
        pipe((0,.807,0),(s*.127,.934,0),.04,.031,gold)
        pipe((s*.127,.934,0),(s*.147,1.067,0),.033,.02,cloth)
        crest(s*.129,1.033,0,s,1.15)
        if style==1:plate(s*.224,.971,0,.09,.183,.035,gold,s*.042)
        if style==3:plate(s*.135,1.165,0,.04,.17,.033,cloth,s*-.078)
    plate(0,1.122,0,.069,.221,.045,gold)
    plate(0,1.122,.018,.052,.198,.048,cloth)
    cut(0,1.012,.046,.088,.135)
    finish(key+'-weapon')
for ob in kit:ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(root/'art/armory/tide.glb'),use_selection=True,export_normals=False,export_vertex_color='ACTIVE',export_materials='NONE',export_all_vertex_colors=True,export_animations=False)
