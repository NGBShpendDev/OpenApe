"""Contact silhouettes for strike_flow.py. Local X follows each impulse.
Bake component delays into green and tip flexibility into blue. Keep each
family in one mesh so the renderer can instance the whole impact at once.
"""
from math import sin,cos,pi,tau

def sculpt(trail,save,fire,ice,shield,orb):
    # Flash Boil and Fireburst. Thin curls shear off a broad flame tongue.
    for i in range(4):
        a=i*tau/4
        trail(lambda t:(t*(1.22-.126*i),.29*t*cos(a+5*t),
              .26*t*sin(a+5*t)+.18*t*t),.32-.053*i,fire,14,i*.28,1)
    save('Cinder')

    # A curling lip with a broken sheet of spray, viewed along the shore.
    trail(lambda t:(1.16*t-.42*t**5,.18*sin(pi*t),.5*t*t+.15*sin(5*t)),
          .24,orb,16,0,.62)
    for i in range(3):
        trail(lambda t:(.18*i+(.84-.09*i)*t,.14*cos(i+4*t),.15*i*t+.18*sin(3*t)),
              .063,ice,8,.25+.28*i,.71)
    save('Spray')

    # Glacier. The narrow facing edge splits into darker, staggered facets.
    for i,(x,z) in enumerate([(1.15,.06),(.82,.33),(.58,-.28)]):
        trail(lambda t:(x*t,.21*t*(1-i),z*t),.27-.053*i,ice,8,.29*i,0)
        trail(lambda t:(x*(.17+.83*t),.21*t*(1-i)-.03,z*t-.081*sin(pi*t)),
              .039,ice,7,.34+.22*i,0)
    save('Prism')

    # Vary the rhythm of the corners. Two side branches spring from nodes
    # of the main channel and go dark before the core.
    def arc(t):
        knots=[0,.055,-.036,.12,.082,-.09,.025,-.058,.01]
        u=min(7.99999,max(0,8*t));i=int(u)
        return (1.32*t,.12*sin(7*t),knots[i]+(u-i)*(knots[i+1]-knots[i]))
    trail(arc,.089,orb,16,0,.17)
    for j in [0,1]:
        x,y,z=arc(.375+j*.25)
        trail(lambda t:(x+.46*t,y-.09*t,z+(.31*t+.065*sin(9*t))*(1-2*j)),
              .046,ice,9,.35+.24*j,.15)
    save('Channel')

    # A thrust opens into a hollow pressure cone. The tip stays on axis.
    for i in range(3):
        a=tau*i/3
        trail(lambda t:(1.21*t,.28*sin(a+t)*sin(pi*t),.26*cos(a+t)*sin(pi*t)),
              .118,shield,10,.21*i,.13)
    save('Lance')

    # Flight moves carry swept primary vanes and a longer leading edge.
    for i in range(4):
        trail(lambda t:((1.08-.15*i)*t-.51,.21*sin(3*t+.6*i),
                        (.63-.105*i)*t*t-.12-.12*i*t),
              .135-.016*i,shield,11,.22*i,.46)
    save('Plume')
