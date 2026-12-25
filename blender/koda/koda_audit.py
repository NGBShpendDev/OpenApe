from pathlib import Path
import bpy as b
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
src=Path.home()/'Downloads'/'7623.glb'
def read(path):
 b.ops.wm.read_factory_settings(use_empty=True)
 b.ops.import_scene.gltf(filepath=str(path))
 for o in b.context.scene.objects:
  if o.type=='ARMATURE':
   print('ARM',o.name,len(o.data.bones),len(o.animation_data.nla_tracks) if o.animation_data else 0)
   for j in o.data.bones:
    if j.name in ('pelvis','head','foot_l','hand_l','upperarm_l','upperarm_r','neck_01','spine_01','thigh_l','calf_l','lowerarm_l','ball_l'):
      print(j.name,*(tuple(round(v,3) for v in o.matrix_world@a) for a in (j.head_local,j.tail_local)))
  if o.type=='MESH':
   print('MESH',o.name,len(o.data.vertices),len(o.vertex_groups),len(o.data.uv_layers),sum(not any(g.weight>0 for g in v.groups) for v in o.data.vertices),[m.name for m in o.data.materials])
def frame(path):
 s=b.context.scene
 coords=[o.matrix_world@Vector(v) for o in s.objects if o.type=='MESH' for v in o.bound_box]
 a,c=[Vector([f(v[k] for v in coords) for k in range(3)]) for f in (min,max)]
 print('BOUNDS',a,c)
 center=(a+c)/2
 r=max(c-a)
 s.render.engine='CYCLES';s.cycles.samples=4;s.render.resolution_x=520;s.render.resolution_y=520
 s.world=b.data.worlds.new('Studio');s.world.color=(.29,.31,.36)
 for vec in [(1,-1,1.3),(-1,1,1)]:
  b.ops.object.light_add(type='AREA',location=center+Vector(vec)*r)
  l=b.context.object;l.data.energy=85*r*r;l.data.size=r
  l.rotation_euler=(center-l.location).to_track_quat('-Z','Y').to_euler()
 b.ops.object.camera_add()
 s.camera=b.context.object
 for j,v in enumerate([(.36,-1.78,.26),(-.6,1.74,.17)]):
  s.camera.location=center+Vector(v)*r
  s.camera.rotation_euler=(center-s.camera.location).to_track_quat('-Z','Y').to_euler()
  s.render.filepath='/private/tmp/'+path+str(j)+'.png'
  b.ops.render.render(write_still=True)
if __name__=='__main__':
 read(root/'art/hero/ape.glb')
 read(src)
 frame('koda-rest')
