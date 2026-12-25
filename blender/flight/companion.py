"""Check skinning with the runtime joint sampler. Do not save or export the source rigs."""
from pathlib import Path
import sys,bpy,json,numpy as np
from mathutils import Matrix,Euler
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'starters'))
import build,studio
build.export=build.render=lambda *args,**kwargs:None
for kind,poses in json.loads(Path(sys.argv[-1]).read_text()).items():
    build.fit(kind)
    mesh=bpy.data.objects[kind]
    rig=mesh.parent
    assert all(v.groups and abs(sum(group.weight for group in v.groups)-1)<.002 for v in mesh.data.vertices)
    edges=np.array([e.vertices[:] for e in mesh.data.edges])
    def lengths(points):return np.linalg.norm(points[edges[:,0]]-points[edges[:,1]],axis=1)
    base=lengths(np.array([v.co[:] for v in mesh.data.vertices]))
    ratio=np.zeros_like(base)
    peak=np.zeros_like(base)
    worst=np.zeros(len(base),dtype=int)
    sample=max(range(len(poses)),key=lambda i:poses[i]['glide'])
    for i,pose in enumerate(poses):
        for name,rot in pose['angles'].items():
            rig.pose.bones[name].matrix_basis=Matrix.Translation(pose.get('offsets',{}).get(name,(0,0,0))) @ Euler(rot,'ZYX').to_matrix().to_4x4() @ Matrix.Diagonal((*pose['scale'].get(name,[1,1,1]),1))
        bpy.context.view_layer.update()
        data=mesh.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
        xyz=np.empty(len(data.vertices)*3,dtype=np.float32)
        data.vertices.foreach_get('co',xyz)
        assert np.isfinite(xyz).all()
        lengths_now=lengths(xyz.reshape(-1,3))
        current=lengths_now/np.maximum(.001,base)
        worst[current>ratio]=i
        ratio=np.maximum(ratio,current)
        peak=np.maximum(peak,lengths_now)
        if kind=='fire' and i==sample:
            bpy.context.scene.cycles.samples=4
            studio.render(Path(__file__).resolve().parents[2]/'previews/companion/glide.png',(0,0,1.55),(.64,1,.29),7.4,840,510)
    print('COMPANION',kind,len(poses),'poses',len(data.vertices),'vertices, stretch p99 max',np.percentile(ratio,[99,100]),flush=True)
    for edge in (ratio.argmax(),(peak-base).argmax()):
        groups=[[(mesh.vertex_groups[g.group].name,round(g.weight,2)) for g in mesh.data.vertices[v].groups] for v in edges[edge]]
        print('EDGE',kind,'pose',worst[edge],'lengths',round(base[edge],3),round(peak[edge],3),groups,flush=True)
