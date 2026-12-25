"""Ceremonial pieces in the same rest coordinates as binding.py."""
from pathlib import Path
import sys
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'islanders'))
from metal import *
bpy.ops.wm.read_factory_settings(use_empty=True)

def spike(a,b,r,c):
    v=Vector(b)-Vector(a);l=v.length
    tube(a,[(0,.65*r,metal),(.13*l,r,gold),(.3*l,r*.91,c),(.72*l,r*.54,c),(l,.0006,shine)],8,v)

def dial(r,n,c):
    hoop((0,0,0),r,.011,metal,64)
    hoop((0,-.007,0),r,.005,gold,64)
    hoop((0,0,0),r*.88,.006,gold,52)
    for j in range(n):
        a=tau*j/n;x,y=cos(a),sin(a)
        bar((r*.89*x,0,r*.89*y),(r*x,0,r*y),.006,gold,shine)
        if j%3==0:
            orb((r*x,-.009,r*y),.018,c,8)
            spike((r*x,0,r*y),((r+.11)*x,0,(r+.11)*y),.025,c)

def circlet(r,c):
    tube((0,0,0),[(-.022,r*.9,ink),(-.015,r,gold),(0,r*.98,metal),(.009,r,gold),(.015,r*.95,ink)],32)
    for j in range(12):
        a=tau*j/12;x,y=r*sin(a),-r*cos(a)
        spike((x,y,0),(x*1.3,y*1.3,.065+.064*cos(2*a)**4),.022,c if j%2 else gold)
        orb((x,y,0),.013,c,8)

for i,h in enumerate([0xc8a0ff,0x99eeff,0x55ffdf,0xff7326,0xd5ff7d,0xff4417,0xe360ff,0x66ffbe]):
    c=dye(h)
    if i==0:
        dial(.44,48,c)
        for a in [-.72,.72]:hoop((0,0,0),.39,.006,gold,56,a)
    if i==1:
        for s in [-1,1]:
            for j in range(7):
                u=j*.24
                spike((s*.095,0,.04-j*.015),(s*(.17+.27*sin(u)),.1,.42*cos(u)-.11),.036,milk if j%2 else c)
    if i==2:
        circlet(.207,c)
        for j in range(12):
            a=tau*j/12
            orb((.222*sin(a),-.222*cos(a),.056),.024,milk,10)
    if i==3:
        dial(.452,36,c)
        for j in range(12):
            a=tau*(j+.5)/12
            spike((.448*cos(a),0,.448*sin(a)),(.673*cos(a),0,.673*sin(a)),.04,glass)
    if i==4:
        circlet(.163,c)
        for s in [-1,1]:
            for j in range(5):
                p=(s*(.125+.055*j),.05,.068+.124*sin(j*.81))
                bar((.1*s,0,0),p,.012,wood,gold,.006)
                orb(p,.033,c if j%2 else red)
    if i==5:
        for s in [-1,1]:
            for j in range(3):
                x=s*(.129+.063*j);y=.093*j;z=.31-.061*j
                tube((x,y,-.06),[(0,.039,ink),(.07,.042,metal),(.087,.043,gold),(z,.026,slate),(z+.044,.043,metal),(z+.053,.043,gold),(z+.056,.033,red)])
                spike((x,y,z),(x+.04*s,y,z+.19),.03,c)
    if i==6:
        tube((0,0,0),[(-.16,.313,gold),(-.147,.316,metal),(-.135,.304,gold),(-.114,.274,ink),(-.018,.236,tiles),(.007,.235,gold),(.025,.231,ink),(.118,.21,metal),(.154,.184,gold),(.158,.18,ink)],40)
        hoop((0,0,.194),.07,.012,gold)
        for j in range(20):
            a=tau*j/20;x,y=sin(a),cos(a)
            bar((.18*x,.18*y,.14),(.31*x,.31*y,-.144),.009,gold)
            if not j%2:
                bar((.314*x,.314*y,-.15),(.314*x,.314*y,-.24),.004,metal)
                orb((.314*x,.314*y,-.245),.021,c,8)
    if i==7:
        for s in [-1,1]:
            pt=(s*.063,0,0)
            for j,(x,z) in enumerate([(.166,.078),(.23,.18),(.361,.23),(.467,.359),(.49,.477)]):
                end=(s*x,j*.026,z)
                r=.035-j*.0055
                bar(pt,end,r,wood,honey,r*.8,12)
                orb(pt,r,gold,9)
                spike(pt,(pt[0]-s*.039,pt[1]-.04,pt[2]+.151),r*.65,moss)
                if j in (2,3):
                    bar(pt,(pt[0],pt[1],pt[2]-.114),.003,gold)
                    orb((pt[0],pt[1],pt[2]-.114),.018,c)
                pt=end
    finish('Crest'+str(i))
bpy.ops.export_scene.gltf(filepath=str(here.parents[1]/'art/highborn/crests.glb'),export_format='GLB',export_texcoords=False,export_vertex_color='ACTIVE',export_materials='NONE',export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression')
