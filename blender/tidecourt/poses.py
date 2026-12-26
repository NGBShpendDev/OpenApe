import sys,subprocess,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/"koda"))
from koda_audit import b,read,frame,root
from mathutils import Matrix
from shutil import copyfile
hero=json.loads(subprocess.check_output(['node','blender/tidecourt/hero.mjs'],cwd=root))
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
 frame('tidecourt/'+cue)
