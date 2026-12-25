"""Blender -b --factory-startup -P blender/mages.py. Reuses the armament rig's rest joints."""
import gzip, json, sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from armament_parts import *

def loop(x,y,z,r,t,c,lean=0,n=24):
    # Open hoop, flattened to a ribbon along one axis when pitched.
    def p(i):
        a=i*tau/n
        return (x+r*cos(a),y+r*sin(a)*cos(lean),z+r*sin(a)*sin(lean))
    for i in range(n):pipe(p(i),p(i+1),t,t,c,5)

def rose(x,y,z,r):
    for i in range(6):
        a=i*tau/6
        pipe((x,y,z),(x+r*.72*sin(a),y+r*.72*cos(a),z+r*.26),r*.28,r*.41,brass,5)
        plate(x+r*.73*sin(a),y+r*.73*cos(a),z+r*.37,r*.41,r*.47,r*.31,gem,r*.2*sin(a))
    cut(x,y,z+r*.5,r*.42,r*.58)

def crest(x,y,z,s,a=1):
    if key=='vesper':
        for i in range(4):
            plate(x+s*i*.026*a,y+(.068-.021*i)*a,z-i*.011*a,.024*a,(.084-.008*i)*a,.022*a,[gold,cloth,gold,ink][i],s*.063*a)
    elif key=='briar':
        for i in (-1,1):
            plate(x+i*.03*a,y+.028*a,z,.04*a,.096*a,.034*a,cloth,i*.053*a)
        rose(x,y+.056*a,z+.029*a,.048*a)
    else:
        for i in (-1,1):
            plate(x+s*.021*a,y+.056*a,z,.016*a,.103*a,.013*a,gold,i*.066*a)
        cut(x,y+.056*a,z+.006*a,.031*a,.087*a)

def crown(profile,c):
    n=24
    rows([[(x+w*sin(a),y+tilt*sin(a),.052+1.05*w*cos(a)) for a in (i*tau/n for i in range(n))]
          for x,y,w,tilt in profile],n,c)

def headdress():
    if key=='vesper':
        # The inner hatband meets the temples under the upturned brim.
        band(0,1.867,.052,.161,.176,.084,ink,24)
        band(0,1.872,.052,.163,.178,.011,gold,24)
        # Folded travelling hat, raised piping on the floppy brim and an owl feather.
        crown([(0,1.934,.183,0),(0,1.928,.339,.023),(0,1.949,.339,.023),(0,1.98,.186,0)],cloth)
        crown([(0,1.934,.342,.023),(0,1.945,.342,.023)],gold)
        crown([(0,1.958,.197,0),(-.012,2.077,.161,.002),(.017,2.221,.108,-.016),
               (.086,2.336,.056,-.021),(.176,2.355,.026,-.017),(.229,2.29,.003,-.002)],cloth)
        band(-.004,1.976,.052,.198,.206,.054,ink)
        band(-.008,2.026,.052,.193,.201,.011,gold)
        cut(0,2.009,.265,.052,.073)
        crest(-.171,2.034,.116,-1,1.47)
        cut(.228,2.267,.052,.023,.048)
    else:
        crown([(0,1.917,.19,0),(0,1.995,.176,0),(0,2.068,.109,0),(0,2.09,.006,0)],ink)
        band(0,1.911,.052,.195,.205,.038,cloth,24,.023)
        for h in (1.901,1.946):band(0,h,.052,.198,.208,.012,gold,24,.023)
        for s in (-1,1):
            crest(s*.158,1.953,.131,s,1.16)
            pipe((s*.181,1.927,.084),(s*.201,1.786,.109),.011,.005,gold)
            cut(s*.201,1.786,.11,.02,.042)
        if key=='briar':
            for i in range(12):
                a=tau*i/12
                x,z=.169*sin(a),.052+.18*cos(a)
                plate(x,2.022,z,.049,.133+.035*cos(3*a),.041,cloth,.092*sin(a))
                rose(x,1.974,z+.023*cos(a),.047)
            rose(0,2.006,.258,.081)
        else:
            loop(0,2.026,-.094,.246,.011,gold)
            for i in range(9):
                a=pi*i/8
                p=(.246*cos(a),2.026+.246*sin(a),-.094)
                plate(*p,.019,.044,.026,gem if i%2 else gold)
            for i in range(-2,3):
                x=.066*i
                plate(x,2.007,.239-x*x*2.8,.042,.178-.04*abs(i),.03,gold,x*.4)
                plate(x,2.01,.249-x*x*2.8,.028,.142-.032*abs(i),.029,cloth,x*.4)
            cut(0,1.994,.273,.038,.087)
    # Clear the brow when the resting head pitches forward.
    for v in verts:
        v.y+=.036+(.112 if key=='vesper' else .045)*(v.z-.052)
    finish(key+'-helmet','head')

def robes():
    # Split embroidered coat and epaulettes. The hem follows each thigh.
    for y,w,d,h,c in [(1.216,.189,.182,.235,cloth),(1.236,.196,.187,.061,ink),
                       (1.242,.2,.191,.009,gold),(1.411,.226,.199,.102,ink),(1.427,.231,.2,.014,gold)]:
        band(0,y,-.009,w,d,h,c,20,.044)
    for s in (-1,1):
        for i in range(2):
            pipe((0,1.251+i*.101,.185),(s*.165,1.495+i*.014,.135),.012,.028,[gold,cloth][i])
        crest(s*.056,1.378,.191,s,.68)
    cut(0,1.266,.193,.036,.06)
    finish(key+'-chest','spine_05')
    for i in range(2):
        band(.255,1.419+i*.077,-.016,.148-.017*i,.169-.012*i,.086,cloth if i else ink,16,.031)
        band(.255,1.419+i*.077,-.016,.151-.017*i,.172-.012*i,.014,gold,16,.031)
    for side in (-1,1):
        crest(.294,1.516,side*.105-.017,1,.84)
        cut(.257,1.465,side*.158-.018,.038,.059)
    finish(key+'-shoulder','clavicle_l')
    for i in range(3):
        x=.068+.073*i
        y=.847+.034*i
        plate(x,y,.127,.066,.281,.028,brass,-.019)
        plate(x,y+.012,.135,.061,.266,.028,cloth if i!=1 else ink,-.019)
    crest(.139,.699,.162,1,.64)
    cut(.147,.88,.168,.031,.046)
    finish(key+'-tasset','thigh_l')
    # Bell sleeves, with a clear hand for the casting grip.
    pipe((.564,1.504,-.022),(.761,1.504,-.012),.082,.104,cloth,12)
    for x,r in [(.57,.089),(.721,.107),(.754,.112)]:
        pipe((x,1.504,-.014),(x+.012,1.504,-.014),r,r,gold,12)
    crest(.671,1.53,.079,-1,.6)
    cut(.675,1.497,.091,.037,.052)
    finish(key+'-gloves','lowerarm_l')
    for x in (.805,.852,.897):
        band(x,1.468,-.005,.044,.083,.087,ink if x==.805 else cloth,12)
        band(x,1.545,-.005,.045,.086,.015,gold,12)
    cut(.851,1.558,.001,.035,.032)
    finish(key+'-hand','hand_l')
    def toe(h,r,d,z):
        return [(.121+.11*(z+d*cos(a))+r*sin(a)*(1-.26*max(0,cos(a))),h,z+cos(a)*d) for a in (i*tau/16 for i in range(16))]
    rows([toe(.006,.121,.202,.088),toe(.041,.13,.216,.088)],16,brass)
    rows([toe(.037,.132,.217,.088),toe(.052,.13,.213,.088)],16,gold)
    rows([toe(.051,.13,.213,.088),toe(.11,.121,.196,.081),toe(.149,.104,.152,.042),toe(.214,.104,.11,.019)],16,cloth)
    band(.11,.195,.012,.112,.126,.061,ink,16)
    band(.11,.252,.012,.115,.129,.012,gold,16)
    crest(.162,.177,.087,1,.62)
    cut(.121,.192,.144,.044,.074)
    finish(key+'-boots','foot_l')
    for slot,r in [('ring',.024),('amulet',.061)]:
        loop(0,0,0,r,r*.18,gold,n=16)
        for s in (-1,1):crest(s*r*.49,r,.003,s,r*3)
        cut(0,r,.013,r*.62,r*.92)
        finish(key+'-'+slot)

def staff():
    pipe((0,-.811,0),(0,.844,0),.025,.034,ink,12)
    for y in (-.793,-.67,-.189,.161,.526,.705,.793):
        pipe((0,y,0),(0,y+.035,0),.043,.036,gold,10)
    for i in range(9):
        pipe((0,-.153+i*.034,0),(0,-.122+i*.034,0),.033,.029,brass,8)
    cut(0,-.812,0,.045,.092)
    if key=='vesper':
        # Main relief sculpted by Meshy from the Higgsfield concept.
        model,tris=json.loads(gzip.decompress((root/'blender/vesper-owl.json.gz').read_bytes()))
        start=len(verts)
        for x,y,z,r,g,b in model:
            verts.append(Vector((x*.574,1.079+y*.574,z*.574)))
            colors.append((r,g,b,1))
        faces.extend(tuple(i+start for i in tri) for tri in tris)
        for s in (-1,1):crest(s*.034,.651,0,s,.9)
    elif key=='briar':
        for s in (-1,1):
            def vine(i):
                a=i*.48
                return (s*.042*sin(a),.228+i*.049,s*.042*cos(a))
            for i in range(12):pipe(vine(i),vine(i+1),.018,.02,cloth)
            for i in range(8):
                def arc(i):
                    a=(i-4)*.339
                    return (s*.212*cos(a),1.047+.242*sin(a),.045*s*sin(a*2))
                pipe(arc(i),arc(i+1),.034-.003*i,.031-.003*i,cloth)
                if i%2==0:
                    x,y,z=arc(i)
                    pipe((x,y,z),(x+s*.072,y+.083,z),.025,.001,gold)
            plate(s*.092,.889,0,.048,.157,.039,cloth,s*.112)
        rose(0,1.059,0,.135)
        cut(0,1.315,0,.034,.072)
    else:
        # Open compass rose with a crystal suspended at its heart.
        loop(0,1.075,0,.202,.012,gold)
        for i in range(8):
            a=i*pi/4
            v=Vector((sin(a),cos(a),0))
            p=Vector((0,1.075,0))
            pipe(p+v*.148,p+v*(.314 if i%2==0 else .244),.041,.001,gold,4)
            pipe(p+v*.151,p+v*.092,.04,.002,cloth,4)
            plate(*(p+v*.202),.021,.033,.04,gem)
        cut(0,1.075,0,.063,.131)
        for s in (-1,1):
            plate(.044*s,.685,0,.028,.158,.022,gold,s*.047)
            plate(.046*s,.688,.011,.019,.134,.019,cloth,s*.046)
    finish(key+'-weapon')

for key in ('vesper','briar','meridian'):
    headdress()
    robes()
    staff()
for ob in kit:ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(root/'art/armory/mages.glb'),use_selection=True,export_normals=False,export_vertex_color='ACTIVE',export_materials='NONE',export_all_vertex_colors=True,export_animations=False)
