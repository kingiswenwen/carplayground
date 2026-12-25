import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {it, expect} from 'vitest';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
import info from '../content/miniature-town.json';
import {matGround, projectMat, matCamera, matFrame} from '../src/game/playroom/mat-projection';
import {matRoadPoints} from '../src/game/playroom/mat-road';
import {matStops, startMat} from '../src/game/playroom/drive-mat';
import {townIds} from '../src/domain/town';
import {content} from '../src/domain/content';

it('keeps the drivable street, stops and drag bounds registered with the interaction layer', () => {
  for (const p of [
    ...matRoadPoints,
    ...Object.values(matStops),
    startMat().p,
    {x: 60, y: 118},
    {x: 540, y: 380},
  ]) {
    const {x, z} = matGround(p),
      screen = projectMat(x, 0, z);
    expect(screen.x).toBeCloseTo(p.x, 6);
    expect(screen.y).toBeCloseTo(p.y, 6);
  }
});

it('ships the approved street, shared props, rotor pivot and both textured road surfaces', async () => {
  const bytes = readFileSync('public/' + info.path);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  expect(info.bytes).toBe(bytes.length);
  expect(info.sha256).toBe(sha256);
  expect(content.assets.find((a) => a.id === info.id)).toMatchObject({sha256, path: info.path, kind: 'model'});
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({'meshopt.decoder': MeshoptDecoder});
  const doc = await io.readBinary(bytes),
    root = doc.getRoot();
  const nodes = root.listScenes()[0].listChildren();
  let total = 0;
  expect(root.listTextures()).toHaveLength(1);
  for (const [name, count] of Object.entries(info.instances)) {
    const placed = nodes.filter((n) => n.getExtras().part === name);
    expect(placed.length, name).toBe(count);
    const meshes = new Set(placed.map((n) => n.listChildren()[0].getMesh()));
    expect(meshes.size, name).toBe(1);
    const mesh = [...meshes][0]!;
    const parts = mesh.listPrimitives();
    expect(parts).toHaveLength(1);
    const tri = parts[0].getIndices()!.getCount() / 3;
    expect(tri).toBe(info.parts[name as keyof typeof info.parts]);
    total += tri * count;
    expect(parts[0].getAttribute('COLOR_0')).toBeTruthy();
    if (name === 'loop' || name === 'lawn') expect(parts[0].getMaterial()?.getBaseColorTexture()).toBeTruthy();
  }
  expect(total).toBe(info.triangles);
  expect(total).toBeLessThanOrEqual(100000);
  const [rotor] = nodes.filter((n) => n.getExtras().role === 'rotor');
  const [x, y, z] = rotor.getTranslation();
  expect(x).toBeCloseTo(matGround(matStops.mill).x, 4);
  expect(y).toBeGreaterThan(2);
  expect(Math.abs(z - matGround(matStops.mill).z)).toBeLessThan(1);
  const mud = nodes.find((n) => n.getExtras().part === 'mud')!.getTranslation();
  expect(mud[0]).toBeCloseTo(matGround(matStops.mud).x, 4);
  expect(mud[2]).toBeCloseTo(matGround(matStops.mud).z, 4);
  for (const place of [...townIds, 'creek']) {
    expect(content.assets.find((a) => a.id === 'diorama-' + place)).toMatchObject({
      kind: 'image',
      width: 864,
      height: 576,
    });
  }
});

it('keeps all station coordinates invariant within the shared camera and touch margins', () => {
  const cam = new T.PerspectiveCamera(matCamera.fov, matCamera.width / matCamera.height, 0.1, 100);
  const pitch = (matCamera.elevation * Math.PI) / 180;
  cam.position.set(0, matCamera.distance * Math.sin(pitch), matCamera.distance * Math.cos(pitch));
  cam.lookAt(0, 0, 0);
  cam.setViewOffset(
    matCamera.width,
    matCamera.height,
    matFrame.left,
    matFrame.top,
    matFrame.width,
    matFrame.height,
  );
  cam.updateMatrixWorld();
  for (const p of [...matRoadPoints, ...Object.values(matStops), {x: 60, y: 380}, {x: 540, y: 380}]) {
    const ground = matGround(p);
    const ndc = new T.Vector3(ground.x, 0, ground.z).project(cam);
    expect(((ndc.x + 1) * matFrame.width) / 2 + matFrame.left).toBeCloseTo(p.x, 5);
    expect(((1 - ndc.y) * matFrame.height) / 2 + matFrame.top).toBeCloseTo(p.y, 5);
  }
});
