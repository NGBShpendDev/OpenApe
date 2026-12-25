"""Blender deformation audit. Pass JSON from node blender/flight/poses.mjs starters and a review directory after --."""
import sys, json, bpy, numpy as np
from pathlib import Path
from mathutils import Euler,Matrix,Vector as V
sys.path.insert(0,str(Path(__file__).resolve().parent))
import build,studio
build.render=build.export=lambda *args,**kw:None
source,dest=sys.argv[-2:]
poses=json.loads(Path(source).read_text())
dest=Path(dest);dest.mkdir(exist_ok=True,parents=True)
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
    for frame in sorted(set([0,25,60,100,*range(2,len(frames),4)])):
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
        if frame in (0,25,60,100):
            studio.render(dest/(key+str(frame)+'.png'),(0,0,1.8),(.19,-1,.4),7.5,700,500)
        if frame==0:
            focus=rig.pose.bones['Skull'].head.lerp(rig.pose.bones['Breath'].head,.5)
            for side in [-1,0,1]:
                studio.render(dest/(key+'eye'+str(side)+'.png'),focus,(side*1.55,1,.23),1.62,550,420)
    high=np.argsort(ratio*wing)[-5:]
    print('STRETCH',key,'p99,max',np.percentile(ratio[wing],[99,100]),'worst',[(round(float(ratio[i]),2),int(x[i]),int(y[i]),int(z[i])) for i in high],flush=True)
