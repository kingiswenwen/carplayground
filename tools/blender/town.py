"""Car Town. Run via npm run town:build, with --blockout for the framing pass."""
import bpy
import json
from math import pi, sin, cos, hypot, radians, atan, tan
from pathlib import Path
import random
import sys

SEED = 241224
ROOT = Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT))
from parts import Part, xyz

args = sys.argv[sys.argv.index('--')+1:]
out = Path(args[0])
blockout = '--blockout' in args
spec = json.loads((out/'layout.json').read_text())
rng = random.Random(SEED)
bpy.ops.wm.read_factory_settings(use_empty=True)
Part.bake = not blockout
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
cream, teal, red, grass = 0xFFF2D6,0x2DA6AD,0xEB644A,0x93C865


def road():
    # Each sample comes from the same cubic as the driving rules. Offset the
    # two edges in metres, never stretch road width with screen distance.
    path = spec['road']
    # Round only the visible seam where the last and first cubic meet.
    for _ in range(4):
        path=[{k:.5*p[k]+.25*(path[i-1][k]+path[(i+1)%len(path)][k]) for k in ['x','z']}
              if min(i,len(path)-i)<6 else p for i,p in enumerate(path)]
    loop = Part('loop','road',6000)
    plane = Part('lawn','ground')
    plane.box(0,-.105,-3,42,.16,33,grass,0)
    plane.place()
    def offset(i,width,y):
        n=len(path)
        p, before, after=path[i%n],path[(i-1)%n],path[(i+1)%n]
        dx,dz=after['x']-before['x'],after['z']-before['z']
        length=hypot(dx,dz)
        return (p['x']+width*dz/length,y,p['z']-width*dx/length)
    def band(i,a,b,y,color):
        loop.polygon([offset(i,a,y),offset(i+1,a,y),offset(i+1,b,y),offset(i,b,y)],color)
    for i in range(len(path)):
        band(i,-1.68,1.68,0,0x879299)
        for d in [-1,1]:
            lo,hi=sorted([1.67*d,1.89*d])
            band(i,lo,hi,.008,0xFAE5C5)
        if i%2==0:
            band(i,-.053,.053,.015,0xFFF6DF)
    # A short side street meets the ring at the right-hand corner.
    def stripe(x1,x2,z1,z2,y,color):
        loop.polygon([(x1,y,z1),(x1,y,z2),(x2,y,z2),(x2,y,z1)],color)
    stripe(7.83,21,-.72,2.09,.010,0x879299)
    for z in [-.83,2.09]:
        stripe(9.18,21,z,z+.123,.012,0xFAE5C5)
    for j in range(9):
        stripe(10.54+j*1.29,11.06+j*1.29,.64,.73,.014,0xFFF6DF)
    for i in range(6):
        stripe(9.25,10.01,-.55+i*.436,-.346+i*.436,.016,0xFFF6DF)
    loop.place()


def layout():
    road()
    wash, mill, mud = (spec[k] for k in ('wash','mill','mud'))
    shed = Part('wash')
    shed.box(0,1.48,-1.48,5.1,2.96,2.9,teal,.14)
    shed.box(0,3.1,-1.48,5.55,.5,3.3,cream,.1)
    shed.box(0,1.22,0,4.1,2.44,.15,0x287087)
    shed.place(wash['x'],0,wash['z']-.32)
    wheel = Part('mill')
    wheel.tube(0,1.60,0,1.23,3.2,cream,.85)
    wheel.tube(0,3.72,0,1.28,1.27,red,.1)
    wheel.place(mill['x'],0,mill['z']-1.3)
    blades=Part('sails')
    for i in range(4):
        t=pi*i/2+.41
        blades.box(-sin(t)*1.06,cos(t)*1.06,0,.42,1.95,.12,cream,.05,rz=t)
    blades.tube(0,0,.13,.25,.28,red,rx=pi/2)
    blades.place(mill['x'],3,mill['z']-.01,role='rotor')
    puddle=Part('mud')
    puddle.ball(0,0,0,3.85,.10,2.22,0x966039)
    puddle.place(mud['x'],.021,mud['z'])
    for i,x in enumerate([-10.5,-2.55,2.65,10.5]):
        house=Part('house'+str(i))
        house.box(0,1.9,0,4.1,3.8,4.5,cream,.16)
        house.box(0,4,0,4.4,.62,4.9,[red,0xF2A13E,teal,red][i],.15)
        house.place(x,0,-10+.65*(i%2))
    tree=Part('tree','leaf',1000)
    tree.tube(0,.75,0,.16,1.55,0x996139,.12,sides=9)
    tree.ball(0,2,0,1.65,2.18,1.65,0x4EAB64)
    for x,z in [(-10,-3),(-9,1),(-6,8),(-4,-6),(0,-6),(4,-7),(8,-4),(9,2),(6,8)]:
        tree.place(x,0,z)
    if blockout:
        car=Part('reference')
        car.box(0,.53,0,4.65,.75,2,0xFFC126,.2,steps=3)
        car.box(-.25,1.01,0,2.24,.61,1.66,0x235470,.22,steps=3)
        for x in [-1.48,1.48]:
            for z in [-1,1]:
                car.tube(x,.34,z,.34,.25,0x1B2731,rx=pi/2,sides=24)
        car.place(spec['start']['x'],0,spec['start']['z'],-.38)



def detailed():
    from village import (washhouse, windmill, house, furniture, IVORY, TEAL, MINT,
                         RED, CORAL, GRASS, LEAF, BUTTER, STEEL, DARK, HONEY)
    road()
    wash, mill, mud = (spec[k] for k in ('wash','mill','mud'))
    washhouse().place(wash['x'],0,wash['z']-1.48,turn=.108)
    tower,sails=windmill()
    tower.place(mill['x']+.22,0,mill['z']-1.86,turn=-.14)
    sails.place(mill['x'],3.23,mill['z']-.25,scale=1.06,role='rotor')
    home=house('home',0xFFC765,RED)
    chalet=house('chalet',0xFFCB9A,TEAL)
    shop=house('shop',0xFFE3A3,CORAL,True)
    home.place(-2.15,0,-11.20,-.15,.713)
    shop.place(2.64,0,-10.37,.13,.768)
    chalet.place(10.73,0,-10,-.31,.758)
    chalet.place(-12.86,0,-12.49,.39,.658)
    tree,fir,lamp,bench,fence,hydrant,cone,sign,flowers=furniture()
    for i,(x,z,s) in enumerate([(-10.99,-3.45,1.26),(-9.30,1.14,.91),(-7.98,5.47,.98),
                    (-4.02,-6.83,.81),(.05,-7.61,.93),(4.76,-6.33,.78),
                    (8.06,-4.92,1.05),(9.9,-2.48,1.17),(10.49,-1.32,.88),(7.74,5.52,.95),
                    (5.89,8.44,.76),(-6.32,9.32,.72)]):
        tree.place(x,0,z,i*.76,s)
    for i in range(16):
        fir.place(-18+i*2.21,0,-14-rng.uniform(0,4),i,rng.uniform(.52,1.17))
    for x,z in [(-10.01,-2.12),(-2.94,-5.98),(3.25,-5.98),(9.24,-.95),(6.32,5.91)]:
        lamp.place(x,0,z,scale=.86)
    for x,z,t in [(-1.52,-6.67,.10),(8.67,2.84,-1.25)]:
        bench.place(x,0,z,t)
    for x,z,t in [(-6.54,8.89,.04),(-4.37,9.11,.17),(4.63,8.63,0),(6.73,8.4,.18),
                  (-9.53,.18,1.27),(9.49,3.74,1.17),(-10.42,-7,.35),
                  (-1.84,-7.51,0),(1.06,-7.23,0),(6.71,-6.51,-.21)]:
        fence.place(x,0,z,t)
    hydrant.place(5.26,7e-3,6.86,-.33)
    hydrant.place(-3.42,0,-5.7,.2)
    sign.place(-6.95,0,5.15,.35,.84)
    sign.place(7.22,0,-4.08,-.16,.96)
    for x,z in [(-4.66,8.31),(-5.34,7.89),(-3.75,-2.56),(7.65,4.51)]:
        cone.place(x,.02,z,turn=x)
    for x,z in [(-9.21,-.09),(-4.75,-5.84),(1.05,-6.19),(4.17,-6.51),
                (7.83,-3.37),(-6.34,7.78),(4.35,8.23),(6.5,5.92),(9.41,-1.42),
                (-3,8.94),(.98,8.91),(-1.73,8.96),(6.03,8.34)]:
        flowers.place(x,.015,z,x*.6)
    verge=Part('verge','ground',8000)
    for i in range(16):
        x=i*1.34-10
        for row in [0,1]:
            verge.box(x,.034,-6.13-1.11*row,1.33,.11,1.09,0xE9D8AD if (row+i)%3 else 0xFBE4BE,.042)
    # Rounded backdrop hills have their own palette; no gameplay hits here.
    for i in range(11):
        x=i*4.95-24
        verge.ball(x,-.7,-20-rng.random()*6,10+rng.random()*6,8+rng.random()*5,8,
                   [0x89C875,0x56B393,0x98CE7B][i%3],detail=2)
    for i in range(41):
        x,z=rng.uniform(-8,8),rng.choice([rng.uniform(9.1,10.2),rng.uniform(-9,-7.4)])
        verge.ball(x,.016,z,.17,.086,.27,LEAF if i%3 else 0x5DA14F,detail=1,ry=x*2)
        verge.ball(x+.07,.023,z-.10,.12,.125,.25,GRASS,detail=1,ry=x*2+.87)
    # A broken chain of little hillocks without blocking the driving plane.
    for x,z,r in [(-10,-7.5,1.56),(-6.2,-8.3,1.25),(6.9,-9,1.47),(11,-4.15,2.26)]:
        verge.ball(x,-.09,z,r*2,r*1.23,r*2.1,0x7EC354)
    verge.place()
    hedge=Part('hedge','leaf',950)
    for i in range(4):
        x=(i-1.5)*.438
        hedge.ball(x,.171,0,.86,.74+(i%2)*.24,.92,[0x328968,0x71AF48,0x419B64,LEAF][i])
        for j in [-1,1]:
            hedge.ball(x+.16*j,.467+(i%2)*.094,.181,.184,.178,.17,IVORY if j<0 else BUTTER,detail=1)
    for i in [-1,1]:
        for j in range(5):
            if i>0 and j in (1,2,3):
                continue
            hedge.place(i*(9.58+.86*j),-.02,4.37-1.86*j,i*1.16)
        for j in range(3):
            hedge.place(i*(3.48+1.91*j),-.02,10.9-.114*j,i*.13)
    road_mud=Part('mud','ground',1600)
    for x,z,w,d in [(0,0,3.69,2.15),(-1.09,.09,1.92,1.68),(.61,-.49,2.13,1.43),(.63,.47,1.91,1.21)]:
        road_mud.ball(x,0,z,w,.066,d,0x9B5A38,detail=3)
    for x,z in [(-1.4,.45),(-1.79,-.67),(-.85,.92),(.94,-.79),(1.62,.58),(1.98,-.3)]:
        road_mud.ball(x,.021,z,.21,.031,.17,0xA66537,detail=1)
    for x,z,a in [(-.83,-.37,.095),(.71,.33,.165)]:
        road_mud.ball(x,.033,z,.81,.025,.142,0xDA925B,ry=a,detail=2)
    road_mud.place(mud['x'],.019,mud['z'])
    island=Part('island','ground',5600)
    for i in range(12):
        a=i*pi/6
        island.box(1.74*cos(a),.049,1.01*sin(a),.20,.15,.55+.31*abs(sin(a)),IVORY,.054,ry=-a)
    for i in range(9):
        a=i*2*pi/9
        island.ball(1.16*cos(a),.24,.52*sin(a),1,.62,.77,[0x42A965,LEAF][i%2])
        island.ball(1.16*cos(a),.51,.52*sin(a),.23,.25,.23,[IVORY,BUTTER,CORAL][i%3])
    island.ball(0,.24,0,1.44,.86,1.16,0x58AB59)
    island.place(-.39,0,1.31,.03)
    crossing=Part('crossing','road')
    for i in range(7):
        crossing.box(0,.019,(i-3)*.42,1.18,.012,.23,IVORY,0)
    crossing.place(-.74,0,-2.88,-.187)
    iron=Part('drain','metal')
    iron.tube(0,.015,0,.345,.035,STEEL,sides=24)
    for j in range(-2,3):
        iron.box(j*.108,.036,0,.055,.012,.44-.028*j*j,DARK,0)
    iron.place(4.17,0,3.15,.57)
    iron.place(-6.22,0,1.08,-.4)


def preview():
    c=spec['camera']
    a=radians(c['elevation'])
    cam=bpy.data.cameras.new('Child')
    obj=bpy.data.objects.new('Child',cam)
    bpy.context.collection.objects.link(obj)
    obj.location=xyz(0,c['distance']*sin(a),c['distance']*cos(a))
    obj.rotation_euler.x=pi/2-a
    cam.sensor_fit='VERTICAL'
    frame=spec['frame']
    cam.angle=2*atan(tan(radians(c['fov'])/2)*frame['height']/c['height'])
    cam.shift_y=(c['height']/2-frame['top'])/frame['height']-.5
    scene.camera=obj
    world=bpy.data.worlds.new('Sky')
    scene.world=world
    if not world.use_nodes: world.use_nodes=True
    sky=world.node_tree.nodes.get('Background')
    sky.inputs['Color'].default_value=(.68,.86,1.,1.)
    sky.inputs['Strength'].default_value=.88
    lamp=bpy.data.lights.new('Sun','SUN')
    lamp.energy=3
    lamp.angle=.14
    sun=bpy.data.objects.new('Sun',lamp)
    bpy.context.collection.objects.link(sun)
    sun.rotation_euler=xyz(6,-10,-4).to_track_quat('-Z','Y').to_euler()
    if '--cycles' not in args:
        scene.render.engine='BLENDER_EEVEE'
        scene.eevee.taa_render_samples=12
    else:
        scene.render.engine='CYCLES'
        scene.cycles.samples=6
        scene.cycles.use_denoising=True
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.render.resolution_x=1200
    scene.render.resolution_y=846
    scene.render.resolution_percentage=100
    scene.render.filepath=str(out/'preview.png')
    bpy.ops.render.render(write_still=True)


if blockout:
    layout()
else:
    detailed()
triangles=sum(Part.totals[key]*count for key,count in Part.instances.items())
print('Triangles',triangles,Part.totals,flush=True)
if triangles > Part.budget:
    raise ValueError('Town exceeds triangle budget')
(out/'budget.json').write_text(json.dumps(dict(triangles=triangles,parts=Part.totals,instances=Part.instances),indent=2))
if not blockout:
    from bake import contact_atlas
    contact_atlas(out,SEED)
    bpy.ops.export_scene.gltf(filepath=str(out/'town.glb'),export_format='GLB',
        export_copyright='CarPlayground original miniature town',export_extras=True,
        export_yup=True,export_animations=False,export_vertex_color='ACTIVE')
if '--no-preview' not in args:
    preview()
