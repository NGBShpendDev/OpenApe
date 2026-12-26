"""Run node blender/exchange-sample.mjs first. Read runtime poses on a disposable
import of the original skinned mesh, never writing to the model or abbey scene."""
import bpy, json, math, sys
from pathlib import Path
from mathutils import Matrix,Vector
folder=Path(__file__).resolve().parents[1]
paired='--pairs' in sys.argv
branches='--branches' in sys.argv
trades='--trades' in sys.argv
links='--links' in sys.argv
samples=json.loads(Path('/tmp/openape-pairs.json' if paired else '/tmp/openape-branches.json' if branches else '/tmp/openape-links.json' if links else '/tmp/openape-trades.json' if trades else '/tmp/openape-exchange.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(folder/'art/hero/ape.glb'),bone_heuristic='BLENDER')
arm=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
print('Bones',len(arm.data.bones),'animation tracks',len(bpy.data.actions))
for o in bpy.context.scene.objects:
    if o.type=='MESH' and o.vertex_groups and any(m.type=='ARMATURE' for m in o.modifiers):
        o.hide_render='FlipFlop' in o.name or 'FishermansHat' in o.name
        unweighted=sum(not any(g.weight>.001 for g in v.groups) for v in o.data.vertices)
        print(o.name,len(o.vertex_groups),'groups',unweighted,'unweighted vertices')
        for g in o.vertex_groups:
            if g.name in ['hand_l','foot_l','pelvis','spine_03','upperarm_l','calf_l']:
                weight=sum(i.weight for v in o.data.vertices for i in v.groups if i.group==g.index)
                if weight>0:print(' ',g.name,round(weight,3))
before=set(bpy.context.scene.objects)
bpy.ops.import_scene.gltf(filepath=str(folder/'art/hero/staff.glb'))
staff={o:o.matrix_world.copy() for o in set(bpy.context.scene.objects)-before if not o.parent}
scene=bpy.context.scene
swap=Matrix.Rotation(math.pi/2,4,'X')
def matrix(data):
    return swap@Matrix([data[i:i+4] for i in range(0,16,4)]).transposed()
rest=samples['frames'][0]['bones']
offsets={b.name:matrix(rest[b.name]).inverted()@arm.matrix_world@b.matrix_local for b in arm.data.bones if b.name in rest}
assert len(offsets)==89, len(offsets)
camera=bpy.data.cameras.new('Contact review')
camera.type='ORTHO'
camera.ortho_scale=3.9
obj=bpy.data.objects.new('Contact camera',camera)
scene.collection.objects.link(obj)
scene.camera=obj
scene.render.engine='CYCLES'
scene.cycles.device='CPU'
scene.cycles.samples=3
scene.cycles.max_bounces=2
scene.world=bpy.data.worlds.new('Studio')
scene.world.color=(.7,.78,.84)
light=bpy.data.lights.new('Key',type='SUN')
light.energy=3
key=bpy.data.objects.new('Key',light)
scene.collection.objects.link(key)
key.rotation_euler=(.6,-.7,0)
scene.render.resolution_x=528
scene.render.resolution_y=440
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
for i in range(1,len(samples['frames'])):
    frame=samples['frames'][i]
    for part,local in staff.items():
        part.matrix_world=matrix(frame['shaft'])@swap.inverted()@Matrix.Translation((-.026,0,.052))@local
    desired={name:arm.matrix_world.inverted()@matrix(frame['bones'][name])@off for name,off in offsets.items()}
    for b in arm.pose.bones:
        if b.name not in offsets:continue
        kw={'parent_matrix':desired[b.parent.name],'parent_matrix_local':b.parent.bone.matrix_local} if b.parent and b.parent.name in offsets else {}
        b.matrix_basis=b.bone.convert_local_to_pose(desired[b.name],b.bone.matrix_local,invert=True,**kw)
    bpy.context.view_layer.update()
    error=max((b.matrix.translation-desired[b.name].translation).length for b in arm.pose.bones if b.name in offsets)
    assert error<.001,error
    center=desired['pelvis'].translation+Vector((0,0,.19))
    print('Checking pose',i,frame['label'],'max joint error',error)
    obj.location=center+Vector((-5,4.3,1.8))
    obj.rotation_euler=(center-obj.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=f'/tmp/openape-pair-{i}.png' if paired else f'/tmp/openape-branch-{i}.png' if branches else f'/tmp/openape-link-{i}.png' if links else f'/tmp/openape-trade-{i}.png' if trades else f'/tmp/openape-contact-{i}.png'
    bpy.ops.render.render(write_still=True)
