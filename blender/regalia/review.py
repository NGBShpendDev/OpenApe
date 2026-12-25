"""Drive the original armatures with actual sampled game poses. No source exports."""
import sys, bpy, json, math, re
from mathutils import Vector, Matrix, Euler
from pathlib import Path
root=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(root/'blender/starters'))
import studio
tmp=Path(sys.argv[-1])
poses=json.loads((tmp/'poses.json').read_text())
bindings=(root/'art/world/regalia.js').read_text().split('export const fitting={')[1].split('}')[0]
for kind,frames in poses.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(tmp/(kind+'.glb')))
    studio.setup()
    rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    body=max((o for o in bpy.context.scene.objects if o.type=='MESH'),key=lambda o:len(o.data.vertices))
    # The importer may re-orient bones to point at their first child.
    # Conjugate the sampled rotations back into the imported rest bases.
    basis={b.name:(rig.matrix_world @ b.matrix_local).to_quaternion().to_matrix().to_4x4() for b in rig.data.bones}
    assert all(abs(sum(g.weight for g in v.groups)-1)<.002 for v in body.data.vertices)
    bpy.ops.import_scene.gltf(filepath=str(tmp/'regalia.glb'))
    name=dict(fire='Diadem',ice='Icicle',dark='Thorn')[kind]
    for obj in bpy.context.selected_objects:
        obj.hide_render=obj.name!=name
    diadem=bpy.data.objects[name]
    _,y,z,k,tilt=map(float,re.search(kind+r':(\[[^\]]+\])',bindings).group(1)[1:-1].split(','))
    mat=bpy.data.materials.new('Burnished');mat.use_nodes=True
    tree=mat.node_tree;bs=tree.nodes['Principled BSDF']
    bs.inputs['Metallic'].default_value=.53
    bs.inputs['Roughness'].default_value=.36
    attr=tree.nodes.new('ShaderNodeVertexColor')
    tint=diadem.data.color_attributes.active_color
    attr.layer_name=tint.name
    col=Vector(dict(fire=(1,.077,.012),ice=(.11,.71,1),dark=(.04,.89,.42))[kind])
    for vtx in tint.data:
        a,b,c,_=vtx.color
        vtx.color=(*(Vector((.91,.55,.18) if kind!='ice' else (.47,.76,.96))*a+col*(b*.38+c)),1)
    tree.links.new(attr.outputs[0],bs.inputs['Base Color'])
    diadem.data.materials.clear()
    diadem.data.materials.append(mat)
    local=Matrix.Translation((0,y,z)) @ Euler((tilt,math.pi,0),'ZYX').to_matrix().to_4x4() @ Matrix.Diagonal((k,k,k*.75,1)) @ Matrix.Rotation(-math.pi/2,4,'X')
    for j,pose in enumerate(frames):
        for name,angles in pose['angles'].items():
            if name not in basis:continue
            rotation=Euler(angles,'ZYX').to_matrix().to_4x4() @ Matrix.Diagonal((*pose['scale'].get(name,[1,1,1]),1))
            if name in pose.get('offsets',{}):rotation=Matrix.Translation(pose['offsets'][name]) @ rotation
            rig.pose.bones[name].matrix_basis=basis[name].inverted() @ rotation @ basis[name]
        bpy.context.view_layer.update()
        head=rig.pose.bones['Skull']
        diadem.matrix_world=rig.matrix_world @ head.matrix @ basis['Skull'].inverted() @ local
        assert (head.head-rig.pose.bones['Breath'].head).length>.35
        if j in (5,60,100,127):
            mesh=body.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
            assert all(math.isfinite(v.co.length) for v in mesh.vertices)
        if j==60:
            focus=rig.matrix_world @ head.head.lerp(rig.pose.bones['Breath'].head,.36)
            studio.render(tmp/(kind+'-bank.png'),focus,(-.71,1,.3),1.98,640,500)
    print('REVIEW',kind,len(frames),'poses',flush=True)
