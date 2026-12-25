"""Run in Blender with -- <probe.mjs JSON> <output directory>. Pass --export before those two arguments to write GLBs."""
import sys, json, bpy, numpy as np
from pathlib import Path
from mathutils import Euler,Matrix,Vector as V
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'starters'))
import build,studio
build.render=lambda *args,**kw:None
source,dest=sys.argv[-2:]
poses=json.loads(Path(source).read_text())
dest=Path(dest);dest.mkdir(exist_ok=True,parents=True)
build.out=dest
if "--export" not in sys.argv:build.export=lambda *args,**kw:None
for key,frames in poses.items():
    build.fit(key)
    o=bpy.data.objects[key];rig=o.parent
    bpy.context.scene.cycles.samples=4
    mesh=o.data
    coords=np.array([v.co[:] for v in mesh.vertices])
    edges=np.array([e.vertices[:] for e in mesh.edges])
    def lengths(p):return np.linalg.norm(p[edges[:,0]]-p[edges[:,1]],axis=1)
    rest=lengths(coords)
    scale=.0069 if key=='fire' else .0061
    seat,h=dict(fire=(21,24),ice=(67,14),dark=(60,-27))[key]
    local=(coords-rig.data.bones['Rider'].head_local[:])/scale+[0,seat,h]
    x,y,z=local[edges].mean(axis=1).T
    wing=(np.abs(x)>75)&(y<265)&(y>-200)&(z>np.where(np.abs(x)>145,-182,-15))&(rest>.002)
    ratio=np.ones_like(rest)
    pads=[v.index for v in mesh.vertices if any(g.weight>.5 and o.vertex_groups[g.group].name.endswith('Paw') for g in v.groups)]
    feet=[]
    for frame in range(len(frames)):
        pose=frames[frame]
        for name,ang in pose['angles'].items():
            # Three XYZ intrinsic order is Blender ZYX extrinsic.
            rig.pose.bones[name].matrix_basis=Matrix.Translation(pose.get('offsets',{}).get(name,(0,0,0))) @ Euler(ang,'ZYX').to_matrix().to_4x4() @ Matrix.Diagonal((*pose['scale'].get(name,[1,1,1]),1))
        bpy.context.view_layer.update()
        evaluated=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
        points=np.empty(coords.size,dtype=np.float32)
        evaluated.data.vertices.foreach_get('co',points)
        r=lengths(points.reshape(-1,3))/np.maximum(.0001,rest)
        ratio=np.maximum(ratio,r)
        # Include the runtime pitch, roll, bob and altitude at unit scale.
        u,v,w=points.reshape(-1,3)[pads].T
        tilt,roll=pose['pitch'],pose['bank']
        soles=(w*np.cos(roll)-u*np.sin(roll))*np.cos(tilt)+v*np.sin(tilt)
        feet.append(float(soles.min()+pose['bob']+pose['height']))
        if '--stills' in sys.argv and frame in (21,29,64,103,136,160):
            studio.render(dest/(key+str(frame)+".png"),(0,0,1.72),(.67,-1,.17),7.7,720,500)
    print('FEET',key,'walk',np.round(feet[12:24],2),'lowest',np.argmin(feet),round(min(feet),3))
    # Flag individual stretched edges as well as typical strain. A toe or
    # ankle assigned to the tail can be invisible in a side view.
    for label,front in [('Fore',True),('Hind',False)]:
        area=(np.abs(x)>42)&(np.abs(x)<154)&(y<300)&(y>-156)&(z<-52)&(rest>.003)&((y>(74 if key=='fire' else 109))==front)
        high=np.argsort(ratio*area)[-3:]
        if '--detail' in sys.argv:
            for k in edges[high[-1]]:
                print('WEIGHTS',key,label,local[k].astype(int),[(o.vertex_groups[g.group].name,round(g.weight,3)) for g in mesh.vertices[k].groups])
        print('LEG',key,label,np.round(np.percentile(ratio[area],[99,100]),3),[(int(x[j]),int(y[j]),int(z[j])) for j in high])
    for lower in (24,44,60):
        band=(np.abs(x)>lower)&(np.abs(x)<=75)&(y<225)&(y>-110)&(z>-27)&(rest>.002)
        i=np.argmax(ratio*band)
        print('ROOT',key,lower,round(float(ratio[i]),3),int(x[i]),int(y[i]),int(z[i]))
    high=np.argsort(ratio*wing)[-4:]
    print("STRETCH",key,*np.percentile(ratio[wing],[99,100]),[(int(x[j]),int(y[j]),int(z[j])) for j in high],flush=True)
