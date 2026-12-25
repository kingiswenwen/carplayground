import * as T from 'three';
import {Kit, TAU, sin, cos, PI, tile, dice, max} from './kit';
// Needle clusters are mapped onto pitched branch fans. A solid core and staggered
// rings give the crown a different silhouette at every azimuth and elevation.
export function branches(k: Kit) {
  const r = dice(219);
  const foliage = tile(256, 256, (c) => {
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const twig = (x: number, y: number, l: number, a: number, d: number) => {
      const ex = x + cos(a) * l,
        ey = y + sin(a) * l;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(ex, ey);
      const base = d > 1 ? 133 : Math.round(146 + r() * 106);
      c.strokeStyle = 'rgb(' + base + ',' + base + ',' + base + ')';
      c.lineWidth = [1.9, 3.9, 6.5][d];
      c.stroke();
      if (!d) return;
      const n = d === 2 ? 23 : 9;
      for (let j = 0; j < n; j++) {
        const f = 0.04 + (j / n) * 0.96;
        for (const s of [-1, 1]) {
          const bend = d === 2 ? 1.061 - 0.427 * f : 0.917 + r() * 0.24;
          const length = (0.43 + 0.056 * r()) * l * (1 - f * 0.86);
          twig(x + (ex - x) * f, y + (ey - y) * f, length, a + s * bend, d - 1);
        }
      }
    };
    twig(128, 255, 244, -PI / 2, 2);
    twig(125, 243, 172, -1.784, 2);
    twig(132, 243, 172, -1.361, 2);
  });
  foliage.wrapS = foliage.wrapT = T.ClampToEdgeWrapping;
  foliage.anisotropy = 2;
  k.keep(foliage);
  const green = k.keep(
    new T.MeshStandardMaterial({
      map: foliage,
      alphaTest: 0.285,
      roughness: 0.94,
      side: T.DoubleSide,
      vertexColors: true,
    }),
  );
  function pine(far: boolean) {
    const pos: number[] = [],
      normal: number[] = [],
      uv: number[] = [],
      idx: number[] = [],
      colors: number[] = [];
    const n = far ? 7 : 11;
    for (let j = 0; j < n; j++) {
      const f = j / n,
        h = 0.204 + 0.643 * f,
        span = (1 - 0.829 * f) * 0.239;
      const count = far ? 5 : 8;
      for (let b = 0; b < count; b++) {
        const a = TAU * (b / count + 0.379 * j) + r() * 0.315;
        const reach = span * (0.893 + 0.205 * r());
        const bend = -(0.55 + r() * 0.6) + f * f * 1.08;
        const b0 = pos.length / 3;
        for (let i = 0; i < 3; i++) {
          const z = i * 0.5;
          for (let l = -1; l <= 1; l++) {
            const out = reach * z;
            const across = l * reach * (0.52 - 0.19 * z);
            const y =
              h + 0.103 * (1 - f) - 0.053 * max(0, 1 - f) * Math.abs(l) + bend * out * 0.624 + 0.045 * z * z;
            pos.push(out * cos(a) - across * sin(a), y, out * sin(a) + across * cos(a));
            normal.push(0.516 * cos(a), 0.826, 0.516 * sin(a));
            uv.push(l * 0.5 + 0.5, 1 - z);
            const value = 0.56 + 0.285 * z + 0.24 * f;
            colors.push(value, value, value);
          }
        }
        for (let y = 0; y < 2; y++)
          for (let x = 0; x < 2; x++) {
            const q = b0 + y * 3 + x;
            idx.push(q, q + 1, q + 3, q + 3, q + 1, q + 4);
          }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.setIndex(idx);
    return g;
  }
  const leaf = tile(192, 192, (c) => {
    for (let i = 0; i < 147; i++) {
      const p = r() ** 0.62 * 78,
        a = TAU * r();
      const x = 96 + cos(a) * p,
        y = 96 + sin(a) * p;
      const light = Math.round(139 + r() * 107);
      c.fillStyle = 'rgb(' + light + ',' + light + ',' + light + ')';
      c.beginPath();
      c.ellipse(x, y, 5 + r() * 5, 9 + r() * 7, a + r() * 0.73, 0, TAU);
      c.fill();
    }
  });
  k.keep(leaf);
  const broad = k.keep(
    new T.MeshStandardMaterial({map: leaf, alphaTest: 0.52, roughness: 0.92, side: T.DoubleSide}),
  );
  function spray() {
    const a: number[] = [],
      u: number[] = [],
      n: number[] = [],
      idx: number[] = [];
    for (let j = 0; j < 38; j++) {
      const v = j / 19 - 1,
        theta = j * 2.39996,
        b = Math.sqrt(1 - v * v);
      const d = new T.Vector3(cos(theta) * b, v, sin(theta) * b);
      const cross = new T.Vector3(-sin(theta), 0.126 * r(), cos(theta)).normalize();
      const up = cross.clone().cross(d).normalize();
      const radius = 0.76 + r() * 0.235;
      for (const x of [-1, 1])
        for (const y of [-1, 1]) {
          const p = d
            .clone()
            .multiplyScalar(radius)
            .addScaledVector(cross, x * 0.53)
            .addScaledVector(up, y * 0.514);
          a.push(...p.toArray());
          const normal = p.clone().normalize();
          n.push(normal.x, normal.y, normal.z);
          u.push(0.5 + x * 0.5, 0.5 + y * 0.5);
        }
      const q = j * 4;
      idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(a, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
    g.setIndex(idx);
    return g;
  }
  return {pine, green, spray, broad};
}
