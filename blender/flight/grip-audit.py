"""Read-only contact audit on the original skin with the exact runtime matrices."""
from pathlib import Path
import bpy,json,math
from mathutils import Matrix,Vector
folder=Path(__file__).resolve().parents[2]
frames=json.loads(Path('/private/tmp/mud-saddle.json').read_text())['frames']
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(folder/'art/hero/ape.glb'),bone_heuristic='BLENDER')
scene=bpy.context.scene
arm=next(o for o in scene.objects if o.type=='ARMATURE')
for o in scene.objects:
    if o.type=='MESH':
        o.hide_render='FlipFlop' in o.name or 'FishermansHat' in o.name
        if o.vertex_groups:assert all(any(g.weight>.001 for g in v.groups) for v in o.data.vertices)
bpy.ops.import_scene.gltf(filepath=str(folder/'art/hero/reedbound.glb'))
swap=Matrix.Rotation(math.pi/2,4,'X')
def matrix(data):
    return swap@Matrix([data[i:i+4] for i in range(0,16,4)]).transposed()
rest=frames[0]['bones']
offsets={b.name:matrix(rest[b.name]).inverted()@arm.matrix_world@b.matrix_local for b in arm.data.bones if b.name in rest}
assert len(offsets)==89
scene.render.engine='CYCLES'
scene.cycles.samples=4
scene.cycles.max_bounces=2
scene.world=bpy.data.worlds.new('Sky')
scene.world.color=(.53,.61,.7)
bpy.ops.object.light_add(type='SUN',rotation=(.56,.47,0))
bpy.context.object.data.energy=3.3
bpy.ops.object.camera_add(location=(2,-3,1.5))
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=1.85
cam.rotation_euler=(Vector((0,-.15,.2))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.render.resolution_x=760
scene.render.resolution_y=650
scene.render.resolution_percentage=100
for frame in frames[1:]:
    desired={name:arm.matrix_world.inverted()@matrix(frame['bones'][name])@off for name,off in offsets.items()}
    for b in arm.pose.bones:
        if b.name not in offsets:continue
        kw={'parent_matrix':desired[b.parent.name],'parent_matrix_local':b.parent.bone.matrix_local} if b.parent and b.parent.name in offsets else {}
        b.matrix_basis=b.bone.convert_local_to_pose(desired[b.name],b.bone.matrix_local,invert=True,**kw)
    bpy.context.view_layer.update()
    error=max((b.matrix.translation-desired[b.name].translation).length for b in arm.pose.bones if b.name in offsets)
    assert error<.001,error
    if frame['label']==180:
        scene.render.filepath='/private/tmp/openape-grip.png'
        bpy.ops.render.render(write_still=True)
print('PASS:',len(offsets),'bones',len(frames)-1,'poses')
