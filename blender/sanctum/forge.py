"""Run in background from OpenApe. Socket-local sweeps, X across, Y nose, Z up."""
import bpy, math
from mathutils import Vector as V
from pathlib import Path
from math import sin,cos,pi
here=Path(__file__).resolve().parent
art=here.parents[1]/'art/dragon'
bpy.ops.wm.read_factory_settings(use_empty=True)
verts=[]; faces=[]; uv=[]
def sweep(points,radii,flat=1,n=10,flute=0):
    path=list(map(V,points))
    side=V((1,0,0))
    for i,p in enumerate(path):
        tangent=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        side=(side-side.dot(tangent)*tangent).normalized()
        across=tangent.cross(side)
        for j in range(n):
            a=2*pi*j/n
            r=radii[i]*(1+flute*cos(3*a))
            verts.append(p+r*(side*cos(a)+across*sin(a)*flat))
            if i:
                k=len(verts)-1; l=k+1 if j<n-1 else k+1-n
                faces.append((k-n,l-n,l,k))
                u=j/n; v=(i-1)/(len(path)-1); w=i/(len(path)-1)
                uv.extend([(u,v),(u+1/n,v),(u+1/n,w),(u,w)])
def finish(name):
    m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
    layer=m.uv_layers.new()
    for loop,p in zip(layer.data,uv):loop.uv=p
    for f in m.polygons:f.use_smooth=True
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
    verts.clear();faces.clear();uv.clear()
def horn(s,x,y,z,length,r,bend,rise):
    ts=[i/16 for i in range(17)]
    sweep([(s*(x+bend*t**.8),y-length*t,z+rise*(t+.14*sin(2*pi*t))) for t in ts],
          [r*(1-t)**.82*(1+.09*sin(12*pi*t)) if t else 0 for t in ts],.87,12,.14)
for fork in [False,True]:
    for s in [-1,1]:
        horn(s,.114,.09,.012,.82,.111,.215,.43)
        if fork:
            horn(s,.23,-.23,.2,.31,.061,.16,.36)
            horn(s,.10,.03,.03,.48,.065,.08,.47)
    finish('Diadem' if fork else 'Sabres')
for i in range(4):
    horn(1,0,.27-i*.16,.05,.24,.085,0,.29+.12*sin(i*.96))
finish('Ridge')
for s in [-1,1]:
    for j in range(3):
        x=s*(.21+.095*j)
        sweep([(x,.16,.025),(x,.065,.078),(x,-.075,.095),(x,-.48+.1*j,.065)],
              [0,.079,.075,0],.42,8,.12)
finish('Mantle')
for j in range(3):
    horn(1,.07*j,.045,.0,.43-j*.08,.058,.085,.2+.06*j)
finish('Wingthorn')
for s in [-1,1]:
    for j in range(3):
        sweep([(s*x,.36-.24*j,z-.025*j) for x,z in [(.14,-.01),(.39,-.085),(.565,-.26),(.604,-.41),(.56,-.63)]],
              [0,.072,.079,.066,0],2.45,12,.12)
finish('Barding')
for s in [-1,1]:
    for j in [-1,1]:
        sweep([(s*x,.19*j,z) for x,z in [(.105,-.02),(.23,.012),(.39,-.035),(.48,-.16),(.53,-.39)]],[0,.045,.048,.05,0],3.3)
finish('Blanket')
for s in [-1,1]:
    sweep([(s*.45,.06,z) for z in [-.035,-.23,-.32,-.46]],[0,.038,.096,0],.76,8,.15)
finish('Pendulum')
# Flexible reins stretched between bit and pommel each frame.
sweep([(0,i/16,-.065*sin(i*pi/16)) for i in range(17)],[0]+[.017 if i%4 else .024 for i in range(15)]+[0],1,8)
finish('Braid')
for x in [-.095,0,.095]:
    sweep([(x,.01,0),(x,.08,0),(x,.15,0),(x*1.4,.275-abs(x)*.75,0)],[0,.045,.035,0],.08,6)
sweep([(0,-.16,0),(0,-.1,0),(0,.015,0),(0,.09,0)],[0,.092,.145,0],.035,8)
finish('Tracks')
bpy.ops.export_scene.gltf(filepath=str(art/'sanctum.glb'),export_format='GLB',export_yup=False,export_animations=False)
# Inspect existing skins in a second, disposable scene. Do not re-export them.
for key in ['starters/fire','starters/ice','starters/dark','cinder']:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(art/(key+'.glb')))
    rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    for name in ['Skull','Rider','Neck','CarpusL','Withers']:
        bone=rig.data.bones.get(name)
        print(key,name,tuple(round(x,3) for x in bone.head_local) if bone else '-')
    for ob in bpy.context.scene.objects:
        if ob.type!='MESH' or not ob.vertex_groups:continue
        print('skin',ob.name,len(ob.data.vertices),'unweighted',sum(not v.groups for v in ob.data.vertices))
    for name in ['Neck','Skull','WingL','WingR']:
        b=rig.pose.bones.get(name)
        if b:b.rotation_mode='XYZ';b.rotation_euler.x=.16
    bpy.context.view_layer.update()
    for ob in bpy.context.scene.objects:
        if ob.type=='MESH' and ob.vertex_groups:
            posed=ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
            assert all(math.isfinite(c) for v in posed.data.vertices for c in v.co)
