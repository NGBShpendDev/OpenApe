"""Replay the runtime sample on a copy of Cinder's source rig. Never save the source."""
import bpy,json,sys,math
from pathlib import Path
from mathutils import Vector
folder=Path(__file__).resolve().parent
frames=json.loads(Path(sys.argv[-1]).read_text())
scene=bpy.context.scene
scene.frame_start=1;scene.frame_end=len(frames);scene.render.fps=24
rig=bpy.data.objects['CinderRig']
rig.animation_data_clear()
bpy.context.preferences.filepaths.save_version=0
for i,f in enumerate(frames,1):
    for name,angles in f['angles'].items():
        bone=rig.pose.bones[name];bone.rotation_mode='XYZ';bone.rotation_euler=angles
        bone.keyframe_insert('rotation_euler',frame=i)
    for name,scale in f['scale'].items():
        bone=rig.pose.bones[name];bone.scale=scale;bone.keyframe_insert('scale',frame=i)
    rig.rotation_mode='ZXY'
    rig.rotation_euler=(f['pitch'],-f['bank'],0)
    rig.location.z=f['bob']+min(1,max(0,(i-11)/15),max(0,(124-i)/14))*3.25
    for prop in ('location','rotation_euler'):rig.keyframe_insert(prop,frame=i)
cam=bpy.data.objects['Flight silhouette']
scene.camera=cam
cam.location=(5,-13,7.6)
cam.rotation_euler=(Vector((0,0,4.4))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.render.resolution_percentage=50
scene.cycles.samples=3
for i in (26,75,105):
    scene.frame_set(i)
    deps=bpy.context.evaluated_depsgraph_get()
    ob=bpy.data.objects['Cinder'].evaluated_get(deps)
    verts=[ob.matrix_world@v.co for v in ob.data.vertices]
    seat=rig.matrix_world@rig.pose.bones['Rider'].head
    print('FLIGHT frame',i,'span',max(p.x for p in verts)-min(p.x for p in verts),'saddle',seat,'low',min(v.z for v in verts))
    scene.render.filepath='/private/tmp/cinder-pose-%s.png'%i
    bpy.ops.render.render(write_still=True)
scene.frame_set(75)
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Flight.blend'),compress=True)
