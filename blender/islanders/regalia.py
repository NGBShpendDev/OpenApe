"""Make the coastal costume and warden regalia kit. Local -Y is forward."""
import sys
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
from metal import *
bpy.ops.wm.read_factory_settings(use_empty=True)
out=here.parents[1]/'art/islanders'
out.mkdir(exist_ok=True)
hues=list(map(dye,[0xbc8eff,0x78e9ff,0x3aeed5,0xff8721,0x88dc53,0xff5426,0xe359ef,0x63efaf]))
def shard(p,q,r,c,n=6):
    v=Vector(q)-Vector(p);h=v.length
    tube(p,[(0,.54*r,tone(c,.48)),(.23*h,r,c),(.61*h,r*.73,tone(c,1.25)),(h,.004,shine)],n,v)
def chain(p,q,r,c,n=6):
    a=Vector(p);d=Vector(q)-a
    for j in range(n):
        x,y,z=a+d*j/(n-1);orb((x,y,z-r*2*sin(pi*j/(n-1))),r,c,6)
def disk(p,r,c):
    tube(p,[(0,r,metal),(.016,r,gold),(.02,r*.81,ink),(.031,r*.72,c),(.055,r*.32,shine)],14,(0,-1,0))
def head(i,c):
    # Wrap the existing headwear in a stitched band with a raised island emblem.
    r=.31 if i in (0,3,6) else .24
    cloth=tone(c,.43)
    tube((0,0,0),[(-.08,.21,wood),(-.058,r,metal),(-.038,r+.01,gold),(-.02,r,cloth),(.003,.232,cloth),(.04,.226,cloth),(.06,.225,gold),(.069,.216,metal),(.127,.19,cloth),(.183,.12,cloth),(.204,.05,tone(c,.81))],32)
    for j in range(18):
        a=tau*j/18;x,y=cos(a),sin(a)
        orb((.228*x,.228*y,.017),.012,gold,6)
        if j%3==0:bar((.20*x,.20*y,.086),(.051*x,.051*y,.198),.008,gold)
    disk((0,-.232,.046),.056,c)
    if i==0:
        tube((0,0,0),[(.11,.201,cloth),(.198,.18,tiles),(.22,.178,gold),(.25,.164,tiles),(.456,.082,ink),(.531,.041,metal),(.56,.018,gold)],24)
        hoop((0,0,.611),.077,.012,gold,20);orb((0,0,.61),.039,c)
    if i in (1,4,7):
        for k in [-1,1]:
            for j in range(5):
                a=.41+j*.32
                shard((k*.16,0,.08),(k*(.22+.18*sin(a)),.055*j,.145+.27*cos(a)),.054,c if j%2==0 else milk if i==1 else moss)
        if i==7:
            for k in [-1,1]:
                bar((k*.13,0,.08),(k*.22,.09,.45),.028,wood,gold,.006)
                bar((k*.18,.06,.26),(k*.34,.11,.38),.019,gold,shine,.002)
    if i==2:
        for k in [-1,1]:
            disk((k*.098,-.224,0),.087,aqua)
            chain((k*.217,-.04,0),(k*.22,.033,-.185),.023,milk)
    if i==3:
        hoop((0,.05,.197),.227,.02,gold)
        for j in range(11):
            a=j*pi/10
            shard((.227*cos(a),.05,.197+.227*sin(a)),(.35*cos(a),.05,.197+.35*sin(a)),.044,glass)
    if i==5:
        for j in [-1,1]:
            x=.118*j
            tube((x,0,.1),[(0,.06,metal),(.115,.06,gold),(.16,.071,wood),(.2,.073,metal),(.23,.069,gold),(.24,.054,ink)])
            disk((x,-.064,.25),.041,glass)
    if i==6:
        for k in [-1,1]:
            bar((0,-.28,.028),(k*.337,-.066,.175),.06,ink,tiles)
            shard((k*.285,-.068,.146),(k*.49,.11,.413),.057,c)
            chain((0,-.276,.017),(k*.24,-.168,.124),.014,gold,9)
    finish('Cap'+str(i))
def tool(i,c):
    bar((0,0,-.16),(0,0,.18),.029,wood,honey,n=12)
    for z in [-.15,-.08,.11,.16]:tube((0,0,z),[(-.013,.033,metal),(0,.038,gold),(.01,.035,gold)],12)
    if i==0:
        tube((0,.23,.158),[(0,.04,metal),(.075,.037,gold),(.078,.048,wood),(.26,.05,wood),(.28,.055,gold),(.31,.066,metal),(.55,.072,honey),(.56,.085,gold),(.58,.087,gold),(.59,.071,aqua)],20,(0,-1,0))
    if i==1:
        for j in range(12):
            tube((0,0,.185+j*.02),[(0,.084,tiles),(.01,.088,c),(.02,.084,milk)],12)
        for z in [.16,.427]:bar((0,0,z),(0,0,z+.02),.105,metal,gold,n=16)
    if i in [2,6,9]:
        tube((0,0,.13),[(0,.053,metal),(.03,.123,gold),(.06,.101,metal),(.18,.137,c),(.24,.112,shine),(.3,.116,c),(.32,.132,gold),(.37,.064,metal),(.42,.019,gold)],12)
        for j in range(6):
            a=j*pi/3;bar((.112*cos(a),.112*sin(a),.16),(.127*cos(a),.127*sin(a),.456),.012,gold)
        hoop((0,0,.59),.07,.011,gold,24)
    if i in [3,7]:
        hoop((0,0,.31),.145,.018,gold);hoop((0,0,.31),.127,.012,metal,28,.8)
        orb((0,0,.31),.064,c,16)
        for j in range(7):
            a=pi*j/6
            shard((.13*cos(a),0,.31+.13*sin(a)),(.221*cos(a),0,.31+.221*sin(a)),.032,c)
    if i==4:
        for j in range(9):
            a=j*tau/9
            shard((0,0,.13),(.173*cos(a),.173*sin(a),.33+.09*cos(4*a)),.06,moss)
        orb((0,0,.29),.095,c)
        orb((0,0,.362),.054,glass)
    if i==5:
        slab((0,0,.234),(.18,.371,.164),slate,.027)
        for k in [-1,1]:slab((0,k*.132,.234),(.194,.048,.182),gold,.012)
        disk((.01,-.19,.235),.052,glass)
    if i==8:
        slab((0,0,.144),(.262,.116,.336),milk,.017)
        for k in [-1,1]:slab((0,k*.063,.144),(.287,.023,.36),wood,.012)
        slab((-.125,0,.144),(.068,.17,.37),oak,.016);disk((0,-.08,.16),.067,gold)
    finish('Tool'+str(i))
def mantle(j):
    col=[tiles,red,moss][j]
    for k in [-1,1]:
        for n in range(3):
            tube((k*.25,0,-.04*n),[(-.06,.141,metal),(-.043,.148,gold),(-.006,.126,col),(.032,.094,col),(.055,.045,gold)],16)
        chain((0,-.236,-.104),(k*.261,-.13,-.027),.016,shine,10)
        if j==2:
            for n in range(4):shard((k*.26,0,0),(k*(.32+n*.044),.04*n,.147-.046*n),.057,moss)
    disk((0,-.23,-.115),.076,[aqua,gold,milk][j])
    if j==1:
        for k in [-1,1]:
            slab((k*.15,.198,-.173),(.29,.214,.409),oak,.047)
            slab((k*.15,.32,-.118),(.082,.043,.281),metal,.012)
    finish('Mantle'+str(j))
def crest(i,c):
    # Distinct moving silhouettes pivot at the back, head or carapace.
    if i in [0,3]:
        r=.93 if i==0 else 1.48
        for a in [0,.42,-.42]:hoop((0,0,0),r,.027,gold,48,a)
        for j in range(18):
            a=j*tau/18
            if i==3 and sin(a)<-.35:continue
            u=1.21 if j%3 else 1.44
            shard((r*cos(a),0,r*sin(a)),(r*u*cos(a),0,r*u*sin(a)),.085,c)
    if i in [1,4]:
        for k in [-1,1]:
            for j in range(7):
                a=j*.44
                shard((k*.26,.18,-.07),(k*(.42+.59*sin(a)),.15,.9*cos(a)),.16,c if j%2 else milk if i==1 else moss)
                if i==4:orb((k*(.51+.65*sin(a)),.19,1.07*cos(a)),.105,red,9)
    if i==2:
        for j in range(15):
            a=tau*j/15
            shard((.82*sin(a),.75*cos(a),0),(1.36*sin(a),1.14*cos(a),.89+.43*cos(4*a)),.188,c)
    if i==5:
        for k in [-1,1]:
            for n in range(3):
                x=k*(.53+.28*n);y=.54*n;h=1.68-.18*n
                tube((x,y,-.41),[(0,.269,wood),(.78,.219,gold),(.85,.184,metal),(h,.167,slate),(h+.08,.228,gold),(h+.23,.229,metal),(h+.26,.18,red)],16)
    if i in [6,7]:
        for k in [-1,1]:
            for j in range(5):
                x=.36+.18*j
                v=(k*(x+.65),.88+j*.22,1.06+.39*cos(j))
                shard((k*x,0,0),v,.194,c if j%2 else ink if i==6 else moss)
                if i==7:chain(v,(v[0],v[1],v[2]-1.2),.051,gold,9)
    finish('Regalia'+str(i))
for i,c in enumerate(hues):head(i,c);tool(i,c);crest(i,c)
tool(8,glass);tool(9,aqua)
for j in range(3):mantle(j)
bpy.ops.export_scene.gltf(filepath=str(out/'regalia.glb'),export_format='GLB',export_texcoords=False,export_vertex_color='ACTIVE',export_materials='NONE',export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression')
