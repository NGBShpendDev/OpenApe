"""Read the exported GLBs in Blender. Measure contact points in rig space."""
import bpy, json, sys
from pathlib import Path
from mathutils import Vector

root=Path(__file__).resolve().parents[2]
data={}
for kind in ('fire','ice','dark','cinder'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    glb=root/'art/dragon'/('' if kind=='cinder' else 'starters')/(kind+'.glb')
    bpy.ops.import_scene.gltf(filepath=str(glb))
    mesh=max((m for m in bpy.context.scene.objects if m.type=='MESH'),key=lambda m:len(m.data.vertices))
    rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    data[kind]={}
    for leg in ('ForeL','ForeR','HindL','HindR'):
        name=leg+'Paw'
        joint=rig.matrix_world@rig.data.bones[name].head_local
        idx=mesh.vertex_groups[name].index
        points=[mesh.matrix_world@v.co for v in mesh.data.vertices if any(g.group==idx and g.weight>.40 for g in v.groups)]
        bottom=min(p.z for p in points)
        pad=[p for p in points if p.z<bottom+.045]
        out=lambda p:[round(n,4) for n in p]
        print('SOLE',kind,leg,out(joint),'low',round(bottom,3),'size',len(pad),out([min(p[i] for p in pad) for i in range(2)]),out([max(p[i] for p in pad) for i in range(2)]))
        lo=[min(p[i] for p in pad) for i in range(2)]
        hi=[max(p[i] for p in pad) for i in range(2)]
        center=Vector(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,bottom))
        data[kind][leg]=out(center-joint)+out([(hi[i]-lo[i])/2 for i in range(2)])
dest=Path(sys.argv[sys.argv.index('--')+1])
dest.write_text('// Generated with blender/footing/soles.py. Paw-local pad offset, half width and half length.\nexport const soles={\n'+
    ',\n'.join(' '+k+':'+json.dumps(v,separators=(',',':')) for k,v in data.items())+'\n}\n')
