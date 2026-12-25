"""Inspect actual skinned vertices and local socket clearances before fitting."""
from pathlib import Path
import bpy,sys
import numpy as np
from mathutils import Vector
for f in sorted(Path(sys.argv[-1]).glob('*.glb')):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(f))
    bones={}
    points=[]
    loose=0
    for o in bpy.context.scene.objects:
        if o.type=='ARMATURE':
            for b in o.data.bones:bones[b.name]=o.matrix_world @ b.head_local
        if o.type=='MESH' and not o.name.startswith('Icosphere') and len(o.data.vertices)!=42:
            loose+=sum(sum(g.weight for g in v.groups)<.99 for v in o.data.vertices)
            points.extend(o.matrix_world @ v.co for v in o.data.vertices)
    a=np.array(points)
    def fmt(p):return ','.join('%.3f'%v for v in p)
    print('FIT',f.stem,fmt(a.min(0)),fmt(a.max(0)),'joints',len(bones),'loose',loose,'actions',len(bpy.data.actions))
    if 'Skull' in bones:
        s=bones['Skull']
        print('SKULL',f.stem,fmt(s),'eyes',fmt(bones.get('Lid1',s)-s),'breath',fmt(bones['Breath']-s))
        a-=np.array(s)
        for y in [0,.12,.24,.36,.48,.60]:
            print('BROW',y,[round(float(max(a[(abs(a[:,1]-y)<.05)&(abs(abs(a[:,0])-x)<.06),2],default=-1)),3) for x in [0,.1,.2,.3]])
    elif bones:
        a-=np.array([*(((a.min(0)+a.max(0))/2)[:2]),a[:,2].min()])
        a/=a[:,2].max()
        print('FRONT',f.stem,[round(float(max(-a[(abs(a[:,2]-z)<.03)&(abs(a[:,0])<.06),1],default=-1)),3) for z in [.6,.72,.8,.88,.94]])
