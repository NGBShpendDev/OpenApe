"""Eight fitted gorgets over the base of the raven's feather ruff."""
from pathlib import Path
import sys
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'islanders'))
from metal import *
bpy.ops.wm.read_factory_settings(use_empty=True)
for i,h in enumerate([0x503073,0x4277a8,0x15746f,0x9c411c,0x416532,0x622634,0x462656,0x286036]):
    c=dye(h)
    trim=stone if i in (1,4,6) else gold
    jewel=[glass,aqua,milk,red,glass,glass,aqua,milk][i]
    # A dipped front. Dark lining closes the hollow between feather tips.
    loops=[]
    for z,r,k,col in [(-.068,.238,1,ink),(-.06,.243,1,trim),(-.048,.24,1,metal),(-.042,.231,1,c),(-.018,.195,.75,tone(c,1.42)),(.004,.177,.42,tone(c,.76)),(.022,.153,.33,c),(.045,.149,.25,tone(c,1.12)),(.066,.145,.11,trim),(.072,.141,.11,ink),(.077,.12,0,ink),(.113,.077,0,ink)]:
        loop=[]
        for j in range(32):
            a=tau*j/32
            loop.append(((r*1.21*sin(a),-r*cos(a),z-.073*k*max(0,cos(a))**2),col))
        loops.append(loop)
    rings(loops)
    for side in (-1,1):
        if i in [1,4,7]:
            for j in range(5):
                x=.182+.024*j
                bar((side*x,-.047,-.064),(side*(x+.053),.081,.106-.03*j),.047,milk if i==1 else moss,trim,.002)
        if i in [0,2,6]:
            for j in range(10):
                a=(j+1)*.151
                orb((.283*side*sin(a),-.226*cos(a),-.039-.113*cos(a)**2),.013,trim if j%2 else milk,6)
        if i in [3,5]:
            for j in range(3):
                tube((.251*side,0,-j*.047),[(-.044,.134,metal),(-.028,.139,trim),(.006,.125,c),(.044,.087,metal),(.059,.043,trim)],12)
    tube((0,-.211,-.104),[(0,.06,ink),(.024,.067,metal),(.033,.068,trim),(.04,.052,ink),(.047,.045,jewel),(.07,.024,shine)],8+i,(0,-1,0))
    finish('Scarf'+str(i))
bpy.ops.export_scene.gltf(filepath=str(here.parents[1]/'art/highborn/mantles.glb'),export_format='GLB',export_texcoords=False,export_vertex_color='ACTIVE',export_materials='NONE',export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression')
