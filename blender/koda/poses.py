"""Inspect the actual runtime deltas and render the companion page portrait."""
import sys,subprocess,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from koda_audit import b,read,frame,root
from mathutils import Matrix
from shutil import copyfile
script="""
import {poseKoda} from './koda-motion.js'
const poses={}
for(const cue of ['guard','search','cheer','storm']){
 const pose=poses[cue]={}
 poseKoda((name,x=0,y=0,z=0)=>pose[name]=[x,y,z],1,0,0,0,0,0,cue,.49)
}
console.log(JSON.stringify(poses))
"""
poses=json.loads(subprocess.check_output(['node','--input-type=module','-e',script],cwd=root))
hero=json.loads(subprocess.check_output(['node','blender/koda/hero-poses.mjs'],cwd=root))
basis=Matrix.Rotation(1.57079632679,4,'X')
for cue,matrices in hero.items():
 read(root/'art/hero/ape.glb')
 rig=next(o for o in b.context.scene.objects if o.type=='ARMATURE')
 for o in list(b.context.scene.objects):
  if o.type=='MESH' and not o.vertex_groups:b.data.objects.remove(o,do_unlink=True)
 for bone in rig.pose.bones:
  if bone.name not in matrices:continue
  m=matrices[bone.name]
  delta=basis@Matrix([m[i:i+4] for i in range(0,16,4)])@basis.inverted()
  bone.matrix=rig.matrix_world.inverted()@delta@rig.matrix_world@bone.bone.matrix_local
  b.context.view_layer.update()
 frame('koda-'+cue)
for cue,rotations in poses.items():
 read(root/'art/koda/7623.glb')
 rig=next(o for o in b.context.scene.objects if o.type=='ARMATURE')
 for o in list(b.context.scene.objects):
  if o.type=='MESH' and not o.vertex_groups:b.data.objects.remove(o,do_unlink=True)
 b.context.scene.render.film_transparent=True
 assert len(rig.data.bones)==87
 for name,(x,y,z) in rotations.items():
  bone=rig.pose.bones[name]
  m=rig.matrix_world@bone.matrix
  pivot=Matrix.Translation(m.translation)
  r=Matrix.Rotation(x,4,'X')@Matrix.Rotation(y,4,'Z')@Matrix.Rotation(-z,4,'Y')
  bone.matrix=rig.matrix_world.inverted()@pivot@r@pivot.inverted()@m
  b.context.view_layer.update()
 for name in ('foot_l','hand_l','hand_r'):
  print(cue,name,rig.matrix_world@rig.pose.bones[name].head)
 frame('koda-'+cue)
copyfile('/private/tmp/koda-storm0.png',root/'art/koda/storm.png')
