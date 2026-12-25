import bpy,os
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
for i,key in enumerate(['sage','razz']):
 bpy.ops.import_scene.gltf(filepath=os.path.abspath('art/'+key+'.glb'))
 arm=next(o for o in bpy.context.selected_objects if o.type=='ARMATURE')
 arm.location.x+=i*1.65
 arm.animation_data.action=None
 for track in arm.animation_data.nla_tracks:
    track.mute=track.name!=['reach','plead'][i]
s=bpy.context.scene;s.frame_set(36)
s.render.engine='CYCLES';s.cycles.samples=5;s.cycles.use_denoising=True
s.world=bpy.data.worlds.new('world');s.world.color=(.38,.43,.57)
for p,col,power in [((-2,-4,4),(1,.77,.58),520),((2,2,3),(.38,.74,1),630)]:
 bpy.ops.object.light_add(type='AREA',location=p)
 l=bpy.context.object;l.data.energy=power;l.data.color=col;l.data.shape='DISK';l.data.size=3
 l.rotation_euler=(Vector((.8,0,1))-l.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(1.55,-8,1.7));s.camera=bpy.context.object
s.camera.rotation_euler=(Vector((.825,0,1.08))-s.camera.location).to_track_quat('-Z','Y').to_euler()
s.camera.data.type='ORTHO';s.camera.data.ortho_scale=3.77
s.render.resolution_x=1280;s.render.resolution_y=820;s.render.filepath=os.path.abspath('previews/court-blender.png')
bpy.ops.render.render(write_still=True)
