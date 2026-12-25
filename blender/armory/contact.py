"""Check the shaft centreline against the posed hand in metres, Y up."""
import json
from pathlib import Path
import sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree

def inspect(data):
    for key in (k for k,m in data.items() if 'origin' in m):
        row=data[key]
        hand=next(m for m in row['meshes'] if m['name']=='BAYC_Fur_Cheetah_GEO')
        tree=BVHTree.FromPolygons(hand['pos'],hand['faces'],all_triangles=True)
        p=Vector(row['origin'])
        a=Vector(row['axis'])
        distances=[]
        # A little surface overlap holds the grip closed, but the axis itself
        # must never sit inside a finger or pass through the palm.
        for k in range(-6,7):
            q=p+.01*k*a
            near,normal,_,d=tree.find_nearest(q)
            distances.append(round(1000*d*(1 if normal.dot(q-near)>0 else -1)))
        print(key,'shaft to skin (mm)',distances)
        assert min(distances)>0 and min(distances)<34, 'Grip misses the hand or pierces the skin'
if __name__=='__main__':
    inspect(json.loads((Path(sys.argv[-1])/'armory.json').read_text()))
