"""Courtyard trades. Moving component origin sits 2.6 m above the plinth."""
from metal import *

def workshop(i,roof,trim,accent):
    pale=tone(accent,1.56)
    tube((0,0,0),[(-.16,1.54,slate),(.29,1.54,stone),(.36,1.31,wood),(.52,1.35,gold),(.61,1.22,trim)],12)
    def barrow(x,y,z,h):
        tube((x,y,z),[(0,.22,metal),(.3,.24,gold),(.39,.155,wood),(h-.35,.14,trim),(h-.28,.22,gold),(h,.19,metal)],10)
        orb((x,y,z+h),.177,accent)
    if i in (0,1,5,6):
        for s in [-1,1]:
            barrow(s*1.09,0,.56,3.71)
            for side in [-1,1]:bar((s*.87,.54*side,.54),(s*1.09,0,1.73),.095,metal,gold)
        slab((0,0,4.13),(2.95,.46,.29),trim,.061)
        for s in [-1,1]:bar((s*1.56,0,4.2),(0,0,4.82),.17,roof,gold)
        if i==0:
            tube((0,0,2.6),[(0,1.45,wood),(.22,1.42,metal),(.33,1.36,gold),(.37,1.21,ink)],32,(0,-1,0))
            for j in range(12):
                a=tau*j/12
                bar((.92*sin(a),-.41,2.6+.92*cos(a)),(1.16*sin(a),-.41,2.6+1.16*cos(a)),.067,shine)
        elif i==1:
            for j in range(21):
                x=(j-10)*.09
                bar((x,0,.76),(x,0,4.11),.041,milk if j%3 else accent)
            for z in [.85,3.95]:bar((-1.29,0,z),(1.29,0,z),.145,oak)
            for j in range(9):
                for s in [-1,1]:bar((0,-.083,1+j*.28),(s*.93,-.083,1.43+j*.28),.085,roof if j%2 else gold)
        elif i==5:
            bar((0,-.76,2.6),(0,1,2.6),.25,wood)
            bar((-1.2,0,2.6),(1.2,0,2.6),.22,metal)
        else:
            bar((0,0,4.3),(0,0,2.6),.094,gold)
            for j in range(6):hoop((0,0,2.7+j*.24),.18,.04,gold,12,j%2*pi/2)
    elif i==2:
        tube((0,0,.6),[(0,.81,metal),(.52,.43,roof),(.91,.81,gold),(1.3,1.58,milk),(1.52,1.62,shine),(1.55,1.53,aqua)],24)
        for j in range(-6,7):
            a=j*.22
            bar((0,.91,1.85),(1.73*sin(a),.71,2.34+1.76*cos(a)),.21,milk,accent,.24)
            orb((1.73*sin(a),.71,2.34+1.76*cos(a)),.24,milk)
    elif i==3:
        tube((0,0,.59),[(0,1,oak),(.36,1.28,red),(1.17,1.21,honey),(1.68,.93,red),(2.12,.57,wood),(3.67,.49,metal),(3.88,.65,gold),(4,.58,ink)],16)
        for z,r in [(1.16,1.24),(1.89,1.21),(2.74,.61),(3.15,.57),(3.92,.54)]:hoop((0,0,z),r,.083,trim,24)
        tube((0,-1.14,1.58),[(0,.79,wood),(.18,.74,metal),(.21,.6,ink),(.25,.49,red)],16,(0,-1,0))
    elif i==4:
        for j,(x,y,h) in enumerate([(-.95,-.08,2.33),(.79,.54,2.17),(.13,.83,3.87)]):
            tube((x,y,.52),[(0,.47,moss),(.79,.3,milk),(h-.5,.17,stone),(h-.12,.61,milk),(h,.82,shine),(h+.11,.91,roof),(h+.47,.59,red),(h+.71,.05,roof)],16)
            for k in range(6):orb((x+.68*sin(k*pi/3),y+.68*cos(k*pi/3),h+.85),.11,shine,8)
    else:
        barrow(0,.18,.58,3.9)
        for j in range(6):
            z=1.56+j*.44
            slab((0,.19,z),(2.18,.18,.39),oak if j%2 else honey,.03,.11*(-1)**j)
            for s in [-1,1]:orb((s*.85,-.026,z),.056,gold,7)
    fixed=finish('Workshop')
    if i==0:
        for a,r in [(0,1.18),(.95,.81)]:bar((0,-.54,0),(sin(a)*r,-.54,cos(a)*r),.098,gold,shine,.019)
        orb((0,-.54,0),.17,accent)
    elif i==1:
        bar((-.86,-.35,0),(.86,-.35,0),.12,metal,gold)
        for j in range(9):
            x=(j-4)*.11
            bar((x,-.35,0),(x+.1,-.35,0),.17,accent,aqua, n=12)
    elif i==2:
        orb((0,-.11,.27),.61,milk,28)
        hoop((0,-.11,.27),.66,.04,gold,32,.44)
    elif i==3:
        for j in range(-3,4):
            x=j*.108
            bar((x,-1.42,-1.32),(x*.54,-1.42,-.71-abs(x)),.12,shine,glass,.02)
    elif i==4:
        for j in range(16):
            a=tau*j/16
            orb((1.39*sin(a),1.39*cos(a),sin(3*a)*.86),.081,accent if j%2 else shine,8)
    elif i==5:
        for r in [.88,1.31]:hoop((0,-.58,0),r,.125,metal,36,pi/2)
        for j in range(12):
            a=tau*j/12
            bar((0,-.58,0),(1.48*sin(a),-.58,1.48*cos(a)),.107,trim,gold)
            slab((1.48*sin(a),-.58,1.48*cos(a)),(.39,.53,.41),honey,.05,q=Matrix.Rotation(a,3,'Y'))
        orb((0,-.73,0),.32,gold)
    elif i==6:
        tube((0,0,0),[(-1.16,1,gold),(-.96,1,metal),(-.89,.81,gold),(-.57,.62,metal),(-.21,.52,gold),(0,.21,trim)],24)
        orb((0,0,-1.28),.19,shine)
    else:
        for s in [-1,1]:
            bar((0,-.35,-.26),(s*1.32,-.35,.54),.127,wood,honey)
            for k in range(4):
                bar((s*(.33+.31*k),-.35,-.088+.19*k),(s*(.43+.39*k),-.35,.76+.31*k),.12,honey,shine,.02)
        orb((0,-.42,-.22),.28,accent)
    return fixed,finish('Motion')
