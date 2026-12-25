"""Original interchangeable toy buildings and furniture for the driving mat."""
from math import pi, sin, cos
from parts import Part

IVORY, BUTTER, LIGHT = 0xFFF1CF, 0xFFCE58, 0xFFFBEA
FIR, LEAF, GRASS = 0x237565, 0x68B74E, 0xB3DA55
CEDAR, HONEY, DARK = 0x995B37, 0xE39542, 0x544236
TEAL, MINT, BLUE = 0x119BA4, 0x66DDCE, 0x367BAD
CORAL, RED, ROSE = 0xFF7252, 0xD64036, 0xFF9983
STEEL, INK, GLASS, SKY = 0x496779, 0x214156, 0x427E99, 0x91D6E2

def washhouse():
    w=Part('wash','wall',15000)
    # The back wall sits behind the road. Round jambs frame an open arch.
    w.box(0,1.52,-1.64,6.08,3.04,2.83,0x2EB8B3,.24,steps=3)
    w.box(0,1.32,-.12,5.38,2.73,.42,LIGHT,.205,steps=3)
    w.box(0,1.31,.02,5.02,2.64,.36,0x12768A,.178,steps=3)
    w.box(0,1.23,.14,4.72,2.49,.27,0x194763,.13,steps=3)
    for i in range(8):
        w.box((i-3.5)*.51,1.18,.277,.495,2.34,.074,0x215F77 if i%2 else 0x21516E,.027)
    for s in [-1,1]:
        w.box(s*2.73,1.58,.17,.61,3.16,.87,IVORY,.155,steps=3)
        w.box(s*2.73,.31,.19,.73,.61,1.0,TEAL,.115,steps=2)
        w.box(s*2.73,.64,.18,.75,.105,1.02,MINT,.045)
        w.box(s*2.73,1.78,.625,.4,.98,.16,INK,.078,steps=2)
        for j,color in enumerate([0x65F5A2,BUTTER,CORAL]):
            w.tube(s*2.73,1.51+.27*j,.725,.105,.065,color,rx=pi/2,sides=12)
        w.tube(s*2.19,1.31,.53,.095,2.58,STEEL)
        for j in range(9):
            w.tube(s*2.19,.33+.225*j,.53,.32,.255,[0x3C92CB,0x66DCF1,0xA1EAF2][j%3],sides=14,bevel=.035)
        for i in range(4):
            w.tube(s*(.31+.47*i),2.41,.6,.076,.18,MINT,sides=9)
    w.box(0,2.68,.54,5.31,.29,.53,TEAL,.09,steps=2)
    w.box(0,3.04,-1.14,6.51,.34,4.43,0x096D82,.15,steps=3)
    w.box(0,3.29,-1.16,6.52,.34,4.41,MINT,.16,steps=3)
    for i in range(11):
        w.box((i-5)*.568,3.46,-1.14,.538,.105,4.04,0x36BFB6,.045)
        w.box((i-5)*.568,3.11,.95,.566,.18,.81,IVORY if i%2 else TEAL,.075,rx=.33,steps=2)
    for x,y,r in [(-1.5,3.69,.33),(1.42,3.54,.26),(-2.0,3.53,.14),(1.92,3.87,.17)]:
        w.ball(x,y,.42,r*2,r*2,r*2,0x80E4F0)
        w.ball(x-r*.33,y+r*.44,.42+r*.81,r*.5,r*.5,r*.31,LIGHT,detail=1)
    w.tube(0,3.85,.74,.97,.36,0x087488,rx=pi/2,sides=40,bevel=.07)
    w.tube(0,3.85,.94,.865,.16,IVORY,rx=pi/2,sides=40,bevel=.045)
    w.ball(0,3.66,1.059,.93,.86,.18,0x2197DB,detail=3)
    w.tube(0,4.06,1.055,.412,.78,0x2197DB,top=.04,sides=22)
    w.ball(-.23,3.63,1.18,.14,.29,.068,LIGHT,rz=.39)
    return w


def windmill():
    w=Part('mill','wall',9400)
    w.tube(0,1.8,0,1.37,3.6,0xFFE7BB,top=.87,sides=32,bevel=.07)
    w.tube(0,.18,0,1.46,.36,HONEY,top=1.4,sides=32,bevel=.07)
    for r,y,h,c in [(1.25,1.65,.12,IVORY),(1.16,2,.18,CEDAR),(.99,3.39,.15,CEDAR),(1.4,3.6,.26,RED)]:
        w.tube(0,y,0,r,h,c,sides=32,bevel=.035)
    for j in range(3):
        r=1.42-j*.396
        w.tube(0,3.9+.418*j,0,r,.52,[CORAL,0xF95839,RED][j],top=r-.47,sides=24,bevel=.04)
    w.ball(0,5.13,0,.33,.39,.33,BUTTER)
    for i in range(10):
        a=i*pi/5
        x,z=sin(a),cos(a)
        if i%2==0:
            w.box(x*1.05,2.61,z*1.05,.43,.78,.13,IVORY,.06,ry=a)
            w.box(x*1.12,2.61,z*1.12,.27,.57,.09,GLASS,.04,ry=a)
            w.box(x*1.17,2.6,z*1.17,.35,.056,.046,IVORY,.01,ry=a)
        if i in [2,8]:
            w.box(x*1.27,1.04,z*1.27,.67,.84,.22,LIGHT,.1,ry=a)
            w.box(x*1.38,1.04,z*1.38,.46,.64,.085,GLASS,.04,ry=a)
    w.box(0,.7,1.31,.97,1.38,.29,CEDAR,.14,steps=3)
    w.box(0,.65,1.42,.74,1.29,.16,TEAL,.078,steps=2)
    w.tube(0,1.03,1.55,.19,.11,LIGHT,rx=pi/2)
    w.tube(0,1.03,1.615,.14,.04,GLASS,rx=pi/2)
    w.ball(.25,.61,1.56,.132,.132,.132,BUTTER)
    for sign in [-1,1]:
        for j in range(3):
            x=(.83+.22*j)*sign
            z=1.1-.235*j
            w.ball(x,.29,z,.78,.81,.69,FIR if j%2 else LEAF)
            w.ball(x-.05,.56,z+.18,.24,.25,.28,ROSE if j%2 else BUTTER,detail=1)
    rotor=Part('sails','wood',4000)
    for i in range(4):
        a=i*pi/2+.42
        def slat(side,extent,z,width,length,depth,color):
            rotor.box(side*cos(a)-extent*sin(a),extent*cos(a)+side*sin(a),z,
                      width,length,depth,color,.028,rz=a)
        slat(0,1.18,0,.16,2.36,.18,CEDAR)
        slat(.24,1.57,-.06,.53,1.58,.13,HONEY)
        slat(.23,1.57,.04,.44,1.51,.115,LIGHT)
        for j in range(4):
            slat(.24,.98+j*.38,.117,.5,.046,.055,0xE6C789)
        slat(.21,2.33,.058,.61,.125,.15,RED)
    rotor.tube(0,0,.08,.392,.28,CEDAR,rx=pi/2,sides=24,bevel=.053)
    rotor.tube(0,0,.24,.307,.21,BUTTER,rx=pi/2,sides=24,bevel=.057)
    rotor.ball(0,0,.36,.32,.32,.21,CORAL)
    return w,rotor


def windows(model,x,y,z,w,h,frame=LIGHT):
    model.box(x,y,z,w,h,.22,frame,.075,steps=2)
    model.box(x,y,z+.117,w-.18,h-.2,.11,GLASS,.04)
    model.box(x,y+.08,z+.176,w-.28,h-.43,.029,0x68AFBF,.01)
    model.box(x,y,z+.19,.054,h-.08,.07,frame,.01)
    model.box(x,y+.065,z+.20,w-.08,.072,.067,frame,.015)
    model.box(x,y-h*.5,z+.06,w+.23,.13,.43,frame,.05)


def house(name,wall,roof,shop=False):
    w=Part(name,'wall',13000)
    w.box(0,1.95,0,4.4,3.9,3.36,wall,.14,steps=3)
    w.box(0,.19,0,4.55,.37,3.48,IVORY,.12,steps=2)
    w.box(0,2.09,0,4.49,.12,3.43,LIGHT,.05)
    for x in [-1.39,0,1.39]:
        windows(w,x,2.92,1.7,.95,1.2)
    for x in [-1.41,1.41]:
        windows(w,x,1.11,1.7,1.18,1.39)
        w.box(x,.44,1.92,1.19,.26,.44,CEDAR,.07)
        for i in range(4):
            w.ball(x-.39+.25*i,.71,2,.35,.4,.37,LEAF,detail=1)
            w.ball(x-.39+.25*i,.88,2.06,.18,.17,.16,RED if i%2 else BUTTER,detail=1)
    w.box(0,.93,1.75,1.05,1.86,.23,LIGHT,.11)
    w.box(0,.9,1.84,.86,1.8,.14,TEAL if not shop else CEDAR,.065)
    w.box(0,1.17,1.93,.66,.81,.08,GLASS,.035)
    w.ball(.28,.68,1.99,.135,.135,.135,BUTTER)
    w.box(0,.075,2.09,1.37,.17,.91,IVORY,.065)
    if shop:
        for i in range(11):
            x=(i-5)*.405
            c=LIGHT if i%2 else roof
            w.box(x,2.05,2.15,.41,.18,1.16,c,.055,rx=.27)
            w.box(x,1.83,2.66,.412,.34,.15,c,.074,steps=2)
        w.box(0,3.9,0,4.78,.3,3.69,IVORY,.13,steps=2)
        w.box(0,4.15,0,4.71,.36,3.65,roof,.13,steps=3)
        w.box(0,4.34,0,4.1,.16,2.95,wall,.07)
        # Enamel sign with a little panel van
        w.box(0,4.17,1.79,2.62,1.03,.31,INK,.14,steps=3)
        w.box(0,4.16,1.99,1.59,.4,.18,BUTTER,.08)
        w.box(-.18,4.38,1.99,1.07,.35,.18,BUTTER,.08)
        for x in [-.48,.48]:
            w.tube(x,3.98,2.12,.16,.1,0x283C47,rx=pi/2)
            w.tube(x,3.98,2.18,.069,.05,LIGHT,rx=pi/2)
    else:
        for i in [-1,1]:
            w.box(i*1.19,4.36,0,2.93,.28,4.01,roof,.13,rz=-i*.52,steps=3)
            w.box(i*1.21,4.28,0,2.85,.2,4.09,IVORY,.084,rz=-i*.52)
            for j in range(5):
                w.box(i*1.18,4.52,-1.55+j*.77,2.85,.15,.185,roof,.064,rz=-i*.52)
        w.box(0,3.7,0,2.37,2.37,3.32,wall,.052,rz=pi/4)
        w.tube(0,4.24,1.69,.396,.175,LIGHT,rx=pi/2,sides=24)
        w.tube(0,4.24,1.79,.284,.083,GLASS,rx=pi/2,sides=24)
        w.box(1.31,4.68,-.98,.65,1.48,.72,wall,.055)
        w.box(1.31,5.43,-.98,.84,.19,.89,roof,.06)
        w.box(0,1.95,1.95,1.44,.23,.75,roof,.069,rx=.22)
    for sign in [-1,1]:
        for z in [-.85,.85]:
            for y in [1.15,2.95]:
                w.box(sign*2.22,y,z,.16,1.2,.94,IVORY,.055)
                w.box(sign*2.31,y,z,.086,.99,.81,GLASS,.03)
                w.box(sign*2.35,y,z,.06,.96,.07,LIGHT,.018)
    return w


def furniture():
    tree=Part('tree','leaf',1000)
    tree.tube(0,.88,0,.17,1.72,CEDAR,.106,sides=10)
    for i in [-1,1]:
        tree.tube(i*.28,1.24,0,.084,.81,CEDAR,.063,rz=-i*.78,sides=9)
        tree.ball(i*.49,1.95,-.067,1.14,1.52,1.21,[0x42A563,0x7EC34D][i>0],rz=-i*.21)
    tree.ball(0,2.44,0,1.62,2.05,1.68,0x65BA53,detail=3)
    for x,y,z in [(-.65,2.1,.53),(.28,2.38,.77),(-.21,2.91,.63),(.79,1.85,.43)]:
        tree.ball(x,y,z,.24,.26,.24,0xFF6A38)
    fir=Part('fir','leaf',1000)
    fir.tube(0,.67,0,.175,1.34,CEDAR,.132,sides=9)
    for i,c in enumerate([0x177A5D,0x299560,0x5CB45B]):
        fir.tube(0,1.25+.68*i,0,1.05-.19*i,1.5,c,.065,sides=14,bevel=.072)
    lamp=Part('lamp','metal')
    lamp.tube(0,.2,0,.22,.39,FIR,.19,bevel=.05)
    lamp.tube(0,1.38,0,.101,2.42,0x28605B,.072,sides=12)
    lamp.tube(0,2.54,0,.27,.13,BUTTER,sides=12,bevel=.021)
    lamp.tube(0,2.86,0,.23,.57,0xFFF4BA,.316,sides=8)
    lamp.tube(0,3.21,0,.43,.26,FIR,.113,sides=12,bevel=.037)
    lamp.ball(0,3.39,0,.19,.19,.19,BUTTER)
    bench=Part('bench','wood')
    for x in [-.71,.71]:
        bench.box(x,.25,0,.13,.5,.58,FIR)
        bench.box(x,.7,-.29,.117,.88,.11,FIR,rx=-.14)
    for j in range(3):
        bench.box(0,.51,-.19+j*.19,1.91,.11,.179,HONEY)
        bench.box(0,.71+.168*j,-.25-j*.02,1.91,.146,.12,HONEY,rx=-.14)
    fence=Part('fence','wood')
    for j in range(5):
        fence.box(-.88+.44*j,.39,0,.265,.79,.12,IVORY,.06,steps=2)
    for y in [.19,.55]:
        fence.box(0,y,-.083,2.2,.12,.13,0xEFCB94)
    hydrant=Part('hydrant','metal')
    hydrant.tube(0,.49,0,.222,.93,RED,sides=16,bevel=.035)
    hydrant.ball(0,.93,0,.5,.41,.5,CORAL)
    for y in [.124,.83]:
        hydrant.tube(0,y,0,.282,.12,0xD33420,sides=16,bevel=.025)
    hydrant.tube(0,.62,0,.149,.83,RED,rz=pi/2,sides=12)
    for x in [-.395,.395]:
        hydrant.tube(x,.62,0,.177,.115,INK,rz=pi/2,sides=12)
    cone=Part('cone')
    cone.box(0,.046,0,.56,.096,.56,0xF45F23,.041)
    for i,c in enumerate([0xFF6B26,LIGHT,0xFF6B26]):
        cone.tube(0,.188+i*.2,0,.216-i*.06,.2,c,.156-i*.06,sides=16)
    sign=Part('sign','metal')
    sign.tube(0,.915,0,.065,1.84,STEEL,sides=10)
    sign.tube(0,1.94,0,.52,.14,LIGHT,rx=pi/2,sides=20)
    sign.tube(0,1.94,.08,.464,.062,BLUE,rx=pi/2,sides=20)
    sign.box(0,1.94,.126,.533,.121,.065,LIGHT)
    for i in [-1,1]:
        sign.box(.155,1.94+.126*i,.126,.135,.362,.062,LIGHT,rz=.796*i)
    flowers=Part('flowers','leaf')
    for i in range(5):
        x=(i-2)*.23
        h=.14+i%2*.057
        flowers.ball(x,h,0,.42,.42,.54,[LEAF,FIR][i%2],detail=1)
        flowers.ball(x,2*h+.039,.06,.189,.175,.202,[LIGHT,BUTTER,ROSE][i%3])
    return tree,fir,lamp,bench,fence,hydrant,cone,sign,flowers
