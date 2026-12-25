"""Read-only inspection of original island cast, in game metres."""
from pathlib import Path
import bpy
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
for name in ['duke','pip','warden','granny','dabney']:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(root/'art/story'/('t_'+name+'.glb')))
    objs=list(bpy.context.scene.objects)
    rig=next(o for o in objs if o.type=='ARMATURE')
    meshes=[o for o in objs if o.type=='MESH' and len(o.data.polygons)>500]
    vtx=[o.matrix_world@v.co for o in meshes for v in o.data.vertices if v.groups]
    lo=min(p.z for p in vtx);h=max(p.z for p in vtx)-lo
    def pos(v):return tuple(round(x/h,3) for x in (v.x,-v.y,v.z-lo))
    print('CAST',name,round(h,3),len(rig.data.bones),'bones',sum(len(o.data.polygons) for o in meshes),'faces',sum(sum(not v.groups for v in o.data.vertices) for o in meshes),'unweighted',len(bpy.data.actions),'clips')
    print('FIT',[(b.name,pos(rig.matrix_world@b.head_local)) for b in rig.data.bones if b.name in ['Head','RightHand','LeftHand','RightFoot','RightShoulder','Spine','head','neck']])
    print('HATS',[(round(j,2),round(max(abs(p.x)/h for p in vtx if (p.z-lo)/h>j),3),round(min(-p.y/h for p in vtx if (p.z-lo)/h>j),3),round(max(-p.y/h for p in vtx if (p.z-lo)/h>j),3)) for j in (.88,.93,.965,.98)])
    print('PARTS',[m.name for m in bpy.data.materials])
