"""Bake static occlusion and road grain onto the street's shared 1K atlas."""
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def blur(layer, radius, passes=2):
    # Separable box splat, followed by another pass to soften the penumbra.
    for _ in range(passes):
        for axis in [0,1]:
            layer = sum(np.roll(layer,i,axis=axis) for i in range(-radius,radius+1))/(2*radius+1)
    return layer


def contact_atlas(folder,seed):
    size=1024
    bpy.context.view_layer.update()
    points, faces = [], []
    for obj in bpy.context.scene.objects:
        if obj['role']!='static' or obj['part'] in ['loop','lawn','crossing','drain','mud']:
            continue
        offset=len(points)
        points.extend(obj.matrix_world @ v.co for v in obj.data.vertices)
        faces.extend([[index+offset for index in p.vertices] for p in obj.data.polygons])
    tree=BVHTree.FromPolygons(points,faces)
    # Known area of interest: +/-16 m X, -20 to +12 m Z. Sample the actual
    # meshes and bake separately from the moveable props and selected car.
    near=np.zeros((size,size),dtype='float32')
    sun=np.zeros_like(near)
    direction=Vector((-.6,-.4,1)).normalized()
    for row in range(size):
        for col in range(size):
            o=Vector(((col+.5)/32-16,20-(row+.5)/32,.04))
            h=tree.ray_cast(o,(0,0,1),1.6)[3]
            if h is not None:
                near[row,col]=1-h/1.6
            if tree.ray_cast(o,direction,10)[0] is not None:
                sun[row,col]=1
    rng=np.random.default_rng(seed)
    # Luminance in texture space. No car shadow is baked into the ground.
    atlas=(247-19*blur(near,9)-33*blur(near,3)-43*blur(sun,2)
           +rng.normal(0,4.7,near.shape))
    (folder/'ground.raw').write_bytes(atlas.clip(0,255).astype('uint8').tobytes())
