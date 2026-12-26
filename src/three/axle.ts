import * as T from 'three';
import {isWheelMesh} from './wheel-meshes';
import {tireContacts} from './contact-shadow';

type Piece = {source: T.Mesh; tags: Uint32Array; bounds: Map<number, T.Box3>; local: Float32Array};
const quadrant = (p: T.Vector3) => (p.x < 0 ? 0 : 2) + (p.z < 0 ? 0 : 1);
type Partition = {mesh: T.Mesh; sets: number[][]};

// Imported cars may group all four wheels, the glass and even the entire
// body into a single mesh. Work on connected triangles, not material names.
function components(source: T.Mesh): Piece {
  const geo = source.geometry,
    pos = geo.attributes.position,
    index = geo.index;
  const count = pos.count,
    tags = new Uint32Array(count),
    local = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) tags[i] = i;
  const find = (i: number) => {
    while (tags[i] !== i) {
      tags[i] = tags[tags[i]];
      i = tags[i];
    }
    return i;
  };
  if (index) {
    for (let j = 0; j + 2 < index.count; j += 3) {
      const first = find(index.getX(j));
      tags[find(index.getX(j + 1))] = first;
      tags[find(index.getX(j + 2))] = first;
    }
  } else {
    // Unindexed triangle soups don't carry reliable connectivity.
    tags.fill(0);
  }
  const bounds = new Map<number, T.Box3>(),
    point = new T.Vector3();
  const whole = isWheelMesh(source) ? [new T.Box3(), new T.Box3(), new T.Box3(), new T.Box3()] : undefined;
  for (let i = 0; i < count; i++) {
    const id = find(i);
    tags[i] = id;
    const q = bounds.get(id) ?? new T.Box3();
    point.fromBufferAttribute(pos, i).applyMatrix4(source.matrixWorld);
    point.toArray(local, i * 3);
    whole?.[quadrant(point)].expandByPoint(point);
    q.expandByPoint(point);
    bounds.set(id, q);
  }
  whole?.forEach((b, i) => {
    if (!b.isEmpty()) bounds.set(-1 - i, b);
  });
  return {source, tags, bounds, local};
}

function hubs(parts: Piece[], contacts: T.Vector2[]) {
  const wheels = contacts.map((a, i) => {
    const g = new T.Group();
    g.position.set(a.x, 0, a.y);
    g.name = 'axle-' + i;
    return g;
  });
  const scores = [0, 0, 0, 0];
  const size = new T.Vector3(),
    p = new T.Vector3();
  for (const part of parts) {
    for (const [key, b] of part.bounds) {
      if (b.min.y > 0.08 || b.max.y > 1.175) continue;
      b.getSize(size);
      b.getCenter(p);
      const q = quadrant(p),
        ground = contacts[q];
      if (
        size.y < 0.416 ||
        size.x / size.y < 0.823 ||
        size.x / size.y > 1.206 ||
        size.z > 0.657 ||
        Math.abs(ground.x - p.x) > 0.158 ||
        Math.abs(ground.y - p.z) > 0.212
      )
        continue;
      const merit =
        (key < 0 ? 0.122 : 0) +
        size.y +
        0.45 * Math.min(0.172, size.z) -
        1.87 * b.min.y -
        0.584 * Math.abs(size.y - size.x);
      if (merit > scores[q]) {
        scores[q] = merit;
        wheels[q].position.copy(p);
        if (size.z < 0.078 || Math.abs(ground.y - p.z) > 0.081) wheels[q].position.z = ground.y;
      }
    }
  }
  return wheels;
}

// Split only complete components contained inside a wheel envelope. A body
// panel crossing that envelope stays intact. Preserve the original triangle
// order, UVs, vertex normals and materials. No source file is altered.
function divide(part: Piece, wheels: T.Group[]): Partition | undefined {
  const {source: mesh, local, tags} = part,
    g = mesh.geometry,
    index = g.index;
  const indices = index?.count ?? tags.length;
  const region = new Int8Array(tags.length);
  region.fill(-1);
  for (let i = 0; i < tags.length; i++) {
    const id = tags[i];
    if (region[id] === 0) continue;
    const x = local[3 * i],
      y = local[3 * i + 1],
      z = local[3 * i + 2];
    const j = (x < 0 ? 0 : 2) + (z < 0 ? 0 : 1);
    const c = wheels[j].position;
    const dx = x - c.x,
      dy = y - c.y,
      dz = z - c.z;
    if (
      Math.abs(dz) > 0.328 ||
      dx * dx + dy * dy > (c.y + 0.043) ** 2 ||
      (region[id] !== -1 && region[id] !== j + 1)
    )
      region[id] = 0;
    else region[id] = j + 1;
  }
  const at = (i: number) => (index ? index.getX(i) : i);
  const sets: number[][] = [[], [], [], [], []];
  for (let i = 0; i + 2 < indices; i += 3) {
    const first = at(i);
    sets[region[tags[first]]].push(first, at(i + 1), at(i + 2));
  }
  if (sets[0].length === indices) return;
  return {mesh, sets};
}

function surface(source: T.BufferGeometry, indices: number[]) {
  const geo = new T.BufferGeometry();
  const lookup = new Map<number, number>();
  const output = indices.map((index) => {
    const prior = lookup.get(index);
    if (prior !== undefined) return prior;
    const next = lookup.size;
    lookup.set(index, next);
    return next;
  });
  for (const [name, attr] of Object.entries(source.attributes)) {
    const data = new Float32Array(lookup.size * attr.itemSize);
    for (const [i, dest] of lookup) {
      for (let c = 0; c < attr.itemSize; c++) data[dest * attr.itemSize + c] = attr.getComponent(i, c);
    }
    geo.setAttribute(name, new T.BufferAttribute(data, attr.itemSize));
  }
  geo.setIndex(output);
  return geo;
}

export function separateRunningGear(root: T.Group, bounds: T.Box3) {
  root.updateMatrixWorld(true);
  const contacts = tireContacts(root, bounds.getSize(new T.Vector3()));
  if (contacts.length !== 4) return;
  const meshes: T.Mesh[] = [];
  root.traverseVisible((mesh) => {
    if (
      mesh instanceof T.Mesh &&
      !(mesh instanceof T.SkinnedMesh || mesh instanceof T.InstancedMesh) &&
      !Array.isArray(mesh.material) &&
      !mesh.geometry.morphAttributes.position?.length &&
      mesh.geometry.attributes.position
    )
      meshes.push(mesh);
  });
  const parts = meshes.map(components);
  const wheels = hubs(parts, contacts);
  if (wheels.some((a) => !a.position.y)) return;
  const batches = parts.map((m) => divide(m, wheels)).filter((p) => !!p);
  for (let i = 1; i <= 4; i++) {
    if (!batches.some((p) => p.sets[i].length >= 18)) return;
  }
  for (const {mesh, sets} of batches) {
    const geo = mesh.geometry;
    for (let i = 0; i < 4; i++) {
      const selected = sets[i + 1];
      if (!selected.length) continue;
      const wheel = wheels[i];
      const part = new T.Mesh(surface(geo, selected), mesh.material);
      part.name = mesh.name;
      part.castShadow = mesh.castShadow;
      part.receiveShadow = mesh.receiveShadow;
      part.matrixAutoUpdate = false;
      const {x, y, z} = wheel.position;
      part.matrix.makeTranslation(-x, -y, -z).multiply(mesh.matrixWorld);
      part.matrixWorldNeedsUpdate = true;
      wheel.add(part);
    }
    if (sets[0].length) mesh.geometry = surface(geo, sets[0]);
    else if (mesh.children.length) mesh.geometry = new T.BufferGeometry();
    else mesh.removeFromParent();
    geo.dispose();
  }
  return wheels;
}
