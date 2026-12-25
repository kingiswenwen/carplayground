import * as T from 'three';

type Solid = T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;

// Only merge untextured, rigid parts attached to the same moving parent.
// The shared shader receives the original linear albedo and PBR factors at
// each vertex. Never merge translucent glass, decal maps or animated meshes.
function solid(mesh: T.Mesh): mesh is Solid {
  const m = mesh.material,
    g = mesh.geometry;
  return (
    m instanceof T.MeshStandardMaterial &&
    !(m instanceof T.MeshPhysicalMaterial) &&
    m.visible &&
    !m.transparent &&
    m.opacity === 1 &&
    !m.flatShading &&
    !m.emissive.getHex() &&
    !m.alphaTest &&
    !m.polygonOffset &&
    !Object.values(m).some((value) => value instanceof T.Texture) &&
    !(mesh instanceof T.SkinnedMesh) &&
    !mesh.children.length &&
    !mesh.morphTargetInfluences &&
    !g.groups.length &&
    g.drawRange.start === 0 &&
    g.drawRange.count === Infinity &&
    !!g.attributes.normal &&
    !(m.vertexColors && g.attributes.color?.itemSize === 4)
  );
}

function combine(parts: Solid[], parent: T.Group) {
  const count = parts.reduce((n, m) => n + m.geometry.attributes.position.count, 0);
  const length = parts.reduce((n, m) => n + (m.geometry.index?.count ?? m.geometry.attributes.position.count), 0);
  const xyz = new Float32Array(count * 3),
    normals = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3),
    surface = new Float32Array(count * 2);
  const index = count > 65535 ? new Uint32Array(length) : new Uint16Array(length);
  const point = new T.Vector3(),
    color = new T.Color(),
    normalMatrix = new T.Matrix3();
  const inverse = parent.matrixWorld.clone().invert(),
    matrix = new T.Matrix4();
  let vertex = 0,
    element = 0;
  for (const part of parts) {
    const g = part.geometry,
      m = part.material,
      a = g.attributes;
    matrix.multiplyMatrices(inverse, part.matrixWorld);
    normalMatrix.getNormalMatrix(matrix);
    const offset = vertex,
      flip = matrix.determinant() < 0;
    for (let i = 0; i < a.position.count; i++, vertex++) {
      point
        .fromBufferAttribute(a.position, i)
        .applyMatrix4(matrix)
        .toArray(xyz, 3 * vertex);
      point
        .fromBufferAttribute(a.normal, i)
        .applyNormalMatrix(normalMatrix)
        .toArray(normals, 3 * vertex);
      color.copy(m.color);
      if (m.vertexColors && a.color) {
        color.r *= a.color.getX(i);
        color.g *= a.color.getY(i);
        color.b *= a.color.getZ(i);
      }
      color.toArray(colors, 3 * vertex);
      surface[2 * vertex] = m.roughness;
      surface[2 * vertex + 1] = m.metalness;
    }
    const at = (i: number) => offset + (g.index ? g.index.getX(i) : i);
    for (let i = 0; i < (g.index?.count ?? a.position.count); i += 3) {
      index[element++] = at(i);
      index[element++] = at(i + (flip ? 2 : 1));
      index[element++] = at(i + (flip ? 1 : 2));
    }
    part.removeFromParent();
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(xyz, 3));
  geometry.setAttribute('normal', new T.BufferAttribute(normals, 3));
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
  geometry.setAttribute('roadSurface', new T.BufferAttribute(surface, 2));
  geometry.setIndex(new T.BufferAttribute(index, 1));
  parent.add(
    new T.Mesh(geometry, new T.MeshStandardMaterial({vertexColors: true, side: parts[0].material.side})),
  );
}

export function batchSolids(parent: T.Group) {
  parent.updateWorldMatrix(true, true);
  const groups = new Map<number, Solid[]>();
  parent.traverseVisible((mesh) => {
    if (!(mesh instanceof T.Mesh) || !solid(mesh)) return;
    const side = mesh.material.side;
    if (!groups.has(side)) groups.set(side, []);
    groups.get(side)!.push(mesh);
  });
  for (const parts of groups.values()) if (parts.length > 1) combine(parts, parent);
}
