import type {Parcel} from '../../domain/experiments';
import * as T from 'three';
import {Kit, group, cos, sin, TAU, PI, ivory, gold, fir, scarlet, lagoon} from './kit';
import {friend, badge} from './friends';
export const labels = {
  rabbit: '兔子',
  cake: '草莓蛋糕',
  dinosaur: '玩具恐龙',
  ball: '彩球',
  bear: '小熊',
  apple: '苹果',
  bag: '背包',
  water: '水壶',
  paper: '彩纸',
};

// The order on the ticket is independent of the positions on the tray.
// Reconstruct both from the round so a resumed trip keeps its original order.
const orders: Record<string, [Parcel, Parcel, Parcel]> = {
  E02: ['rabbit', 'bag', 'bear'],
  C02: ['cake', 'apple', 'ball'],
  C03: ['dinosaur', 'bear', 'ball'],
  H01: ['bag', 'apple', 'dinosaur'],
  L01: ['water', 'rabbit', 'ball'],
  S03: ['paper', 'bag', 'apple'],
};
export function deliveryOrder(id: string, round: number) {
  const items = [...orders[id]];
  const first = id === 'C03' ? round % 3 : 0;
  const wanted = [items[first], items[(first + 1) % 3]];
  if ((id === 'H01' || id === 'L01') && round % 2) wanted.reverse();
  items.push(...items.splice(0, (round + 1) % 3));
  return {items, wanted, capacity: wanted.length};
}

export function parcel(k: Kit, parent: T.Object3D, item: Parcel) {
  const {cyl, ball, box, ring, pipe, finish} = k;
  const g = group(parent);
  let animal: ReturnType<typeof friend> | undefined;
  switch (item) {
    case 'rabbit':
    case 'bear':
      animal = friend(k, g, item);
      animal.root.scale.setScalar(0.812);
      break;
    case 'cake': {
      cyl(g, 0, 0.081, 0, 0.788, 0.112, finish(0x35b398));
      for (let j = 0; j < 3; j++) {
        const r = 0.688 - j * 0.119;
        cyl(g, 0, 0.264 + 0.313 * j, 0, r, 0.291, j === 1 ? 0xe9969e : 0xe1ad79);
        cyl(g, 0, 0.381 + 0.313 * j, 0, r + 0.024, 0.12, 0xffeccd);
        for (let u = 0; u < 9; u++) {
          const a = (TAU * u) / 9;
          ball(g, r * 0.88 * cos(a), 0.4 + 0.313 * j, r * 0.88 * sin(a), 0.11, 0.099, 0.115, ivory);
        }
      }
      for (let j = 0; j < 4; j++) {
        const a = (TAU * j) / 4;
        ball(g, 0.222 * cos(a), 1.181, 0.222 * sin(a), 0.123, 0.155, 0.112, scarlet);
      }
      break;
    }
    case 'dinosaur': {
      ball(g, 0, 0.639, 0, 0.553, 0.462, 0.396, 0x58a04e);
      ball(g, -0.635, 0.533, 0.131, 0.459, 0.162, 0.158, 0x58a04e).rotation.z = -0.224;
      ball(g, 0.251, 0.993, 0, 0.236, 0.488, 0.27, 0x58a04e).rotation.z = -0.321;
      ball(g, 0.421, 1.379, 0.057, 0.364, 0.298, 0.338, 0x58a04e);
      ball(g, 0.504, 1.263, 0.212, 0.364, 0.177, 0.293, 0xc5cb6c);
      for (let j = 0; j < 3; j++)
        cyl(g, -0.409 + 0.194 * j, 0.981 + j * 0.107, 0, 0.14, 0.304, 0xf5ad39, 0, 0, 0.27, 0, 5);
      for (let s of [-1, 1]) {
        ball(g, 0.379 + s * 0.167, 1.47, 0.367, 0.046, 0.064, 0.046, 0x1f1913);
        for (const q of [-1, 1]) ball(g, 0.322 * s, 0.239, 0.217 * q, 0.156, 0.248, 0.134, 0x58a04e);
      }
      break;
    }
    case 'ball': {
      for (let j = 0; j < 6; j++)
        k.put(
          g,
          new T.SphereGeometry(0.627, 8, 18, (j * TAU) / 6, TAU / 6 + 0.002),
          finish([gold, scarlet, ivory, lagoon, 0x5795d1, ivory][j]),
          0,
          0.637,
          0,
          0.11,
          0.2,
          -0.329,
        );
      break;
    }
    case 'apple': {
      for (const s of [-1, 1])
        ball(g, s * 0.157, 0.557, 0, 0.412, 0.503, 0.492, finish(0xea4424, 0.278, 0.05));
      cyl(g, 0, 1.096, 0, 0.043, 0.374, 0x754125, 0, 0, 0.083);
      ball(g, 0.224, 1.213, 0.011, 0.272, 0.101, 0.163, 0x669f3d).rotation.z = 0.264;
      break;
    }
    case 'bag': {
      for (let j of [-1, 1]) ring(g, j * 0.251, 0.697, -0.29, 0.281, 0.075, 0xdc7531, 0, PI / 2);
      box(g, 0, 0.627, 0, 0.936, 1.145, 0.557, gold, 0.186);
      box(g, 0, 0.499, 0.287, 0.797, 0.528, 0.245, 0xed8729, 0.117);
      box(g, 0, 0.719, 0.387, 0.722, 0.093, 0.162, 0xffce55);
      ring(g, 0, 1.18, 0, 0.175, 0.045, 0xbc6a2c);
      badge(k, g, 0, 0.984, 0.296, 'leaf', fir, 0.437);
      break;
    }
    case 'water': {
      cyl(g, 0, 0.612, 0, 0.36, 1.136, finish(0x226cba));
      ring(g, 0.332, 0.969, 0, 0.238, 0.066, ivory);
      cyl(g, 0, 1.225, 0, 0.316, 0.194, ivory);
      cyl(g, 0, 1.388, 0, 0.241, 0.183, lagoon);
      ring(g, 0, 0.266, 0, 0.363, 0.051, gold, PI / 2);
      break;
    }
    case 'paper': {
      for (let j = 0; j < 4; j++)
        box(
          g,
          0,
          0.167 + j * 0.096,
          0,
          1.158,
          0.097,
          0.927,
          [0xe48526, 0xdc402b, 0x55b78c, 0xd4e9fe][j],
          0.029,
          0,
          0.086 * j,
        );
      pipe(
        g,
        [
          [0, 0.591, 0.14],
          [-0.316, 0.789, 0.052],
          [0, 0.573, -0.164],
          [0.317, 0.788, 0.217],
          [0, 0.582, 0.136],
        ],
        0.056,
        scarlet,
      );
      box(g, 0, 0.296, 0, 0.142, 0.474, 0.98, scarlet);
      break;
    }
  }
  if (!animal) k.bake(g);
  return {root: g, breathe: animal?.animate};
}
export function parasol(k: Kit, p: T.Object3D) {
  const g = group(p);
  k.cyl(g, 0, 1.497, 0, 0.041, 2.894, 0x844918);
  k.ring(g, 0.094, 0.147, 0, 0.094, 0.032, k.finish(0xde7223));
  for (let i = 0; i < 10; i++) {
    const geo = new T.SphereGeometry(1.414, 4, 6, (TAU * i) / 10, TAU / 10 + 0.001, 0, 1.203);
    const leaf = k.put(g, geo, i % 2 ? 0xffca53 : 0xe95939, 0, 1.713, 0);
    leaf.scale.y = 0.73;
    leaf.material.side = T.DoubleSide;
  }
  k.ball(g, 0, 2.762, 0, 0.096, 0.096, 0.096, gold);
  k.bake(g);
  return g;
}
