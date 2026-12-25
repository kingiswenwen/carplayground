"""Reusable toy parts. Public coordinates match glTF (metres, +Y up, +Z front)."""
import math
from math import pi, sin, cos
from functools import lru_cache
import bpy
import bmesh
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree


def xyz(x, y, z):
    return Vector((x, -z, y))


@lru_cache(None)
def rgb(code):
    def linear(x):
        return x / 12.92 if x < 0.04045 else ((x + .055) / 1.055) ** 2.4
    return tuple(linear((code >> b & 255) / 255) for b in [16, 8, 0])


def rotation(rx=0, ry=0, rz=0):
    return (Matrix.Rotation(ry, 3, 'Z') @ Matrix.Rotation(-rz, 3, 'Y')
            @ Matrix.Rotation(rx, 3, 'X'))


@lru_cache(None)
def material(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    shader = tree.nodes.get('Principled BSDF')
    vcol = tree.nodes.new('ShaderNodeVertexColor')
    vcol.layer_name = 'Paint'
    tree.links.new(vcol.outputs['Color'], shader.inputs['Base Color'])
    shader.inputs['Roughness'].default_value = {
        'glass': .25, 'metal': .42, 'road': .93, 'leaf': .75, 'wood': .7
    }.get(name, .55)
    if name == 'metal':
        shader.inputs['Metallic'].default_value = .48
    return mat


# Fixed hemisphere quadrature; independent of object traversal order.
directions = []
for i in range(36):
    z = (2 * i + 1) / 36 - 1
    r = math.sqrt(1 - z*z)
    directions.append(Vector((r*cos(i*2.399963), r*sin(i*2.399963), z)))


def occlusion(tree, point, normal):
    """Bake short-range AO in linear vertex colours. No shadowed diffuse map at runtime."""
    start = point + normal * .012
    dark = total = 0.
    for d in directions:
        weight = normal.dot(d)
        if weight < .1:
            continue
        total += weight
        distance = tree.ray_cast(start, d, .6)[3]
        if distance is not None:
            dark += weight * (1 - distance / .6)
    return max(.42, 1 - .86 * dark / max(.01, total))


class Part:
    bake = True
    budget = 100_000
    models = {}
    totals = {}
    instances = {}
    def __init__(self, key, kind='wall', limit=2000):
        self.key, self.kind, self.limit = key, kind, limit
        self.mesh = None
        self.coords, self.faces, self.paint = [], [], []
        self.smooth = []
        Part.models[key] = self

    def mesh_part(self, bm, center, color, angles=(0,0,0), smooth=False):
        rot = rotation(*angles)
        offset = len(self.coords)
        bm.verts.index_update()
        for vertex in bm.verts:
            self.coords.append(rot @ vertex.co + center)
            self.paint.append(rgb(color))
        for face in bm.faces:
            self.faces.append([v.index+offset for v in face.verts])
            self.smooth.append(smooth)
        bm.free()

    def box(self, x,y,z, w,h,d, color, bevel=.035, rx=0,ry=0,rz=0, steps=1):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm,size=1)
        bmesh.ops.scale(bm,vec=(w,d,h),verts=bm.verts[:])
        if bevel:
            bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(bevel, min(w,h,d)*.47),
                             segments=steps,affect='EDGES',profile=.50)
        self.mesh_part(bm,xyz(x,y,z),color,(rx,ry,rz))

    def ball(self, x,y,z, w,h,d, color, rx=0,ry=0,rz=0, detail=2, smooth=True):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm,subdivisions=detail,radius=.5)
        bmesh.ops.scale(bm,vec=(w,d,h),verts=bm.verts[:])
        self.mesh_part(bm,xyz(x,y,z),color,(rx,ry,rz),smooth)

    def tube(self, x,y,z, r,h, color, top=None, rx=0,ry=0,rz=0, sides=16, bevel=0):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=sides,
                              radius1=r,radius2=top if top is not None else r,depth=h)
        if bevel:
            edge = [e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<.001]
            bmesh.ops.bevel(bm,geom=edge,offset=min(bevel,h*.44),segments=2,affect='EDGES')
        self.mesh_part(bm,xyz(x,y,z),color,(rx,ry,rz))

    def polygon(self, points, color):
        index = len(self.coords)
        for p in points:
            self.coords.append(xyz(*p))
            self.paint.append(rgb(color))
        self.faces.append(list(range(index,len(self.coords))))
        self.smooth.append(False)

    def finish(self):
        if self.mesh:
            return
        mesh = bpy.data.meshes.new(self.key)
        mesh.from_pydata(self.coords, [], self.faces)
        mesh.update()
        if mesh.validate():
            raise ValueError('Invalid mesh ' + self.key)
        for p, smooth in zip(mesh.polygons, self.smooth):
            p.use_smooth = smooth
        mesh.calc_loop_triangles()
        if len(mesh.loop_triangles) > self.limit:
            raise ValueError((self.key, len(mesh.loop_triangles), self.limit))
        mesh.materials.append(material(self.kind))
        uv = mesh.uv_layers.new(name='UVMap')
        attr = mesh.color_attributes.new(name='Paint', type='BYTE_COLOR', domain='POINT')
        mesh.color_attributes.active_color = attr
        for face in mesh.polygons:
            axis = max(range(3),key=lambda i:abs(face.normal[i]))
            for j in face.loop_indices:
                co = self.coords[mesh.loops[j].vertex_index]
                uv.data[j].uv = (co[(axis+1)%3]/2,co[(axis+2)%3]/2)
        tree = BVHTree.FromPolygons(self.coords,self.faces) if Part.bake and self.kind not in ('road','ground') else None
        for i, color in enumerate(self.paint):
            ao = occlusion(tree, self.coords[i], mesh.vertices[i].normal) if tree else 1.
            attr.data[i].color = (*[value * ao for value in color],1.)
        self.mesh = mesh
        Part.totals[self.key] = len(mesh.loop_triangles)
        Part.instances[self.key] = 0

    def place(self,x=0,y=0,z=0,turn=0,scale=1,role='static'):
        self.finish()
        obj = bpy.data.objects.new(self.key,self.mesh)
        bpy.context.collection.objects.link(obj)
        obj.location=xyz(x,y,z)
        obj.rotation_euler.z=turn
        obj.scale=(scale,)*3
        obj['part']=self.key
        obj['role']=role
        Part.instances[self.key]+=1
        return obj
