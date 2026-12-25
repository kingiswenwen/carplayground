import * as T from 'three';
import {vehicleModels, vehicleModel} from '../../domain/vehicle-models';
import {getCar} from '../../domain/content';
import {paintColor} from '../../domain/showroom-paint';
import {World, type Pose} from './world';
import {player} from './motor';
import {PI, group, TAU, sin, cos, ivory, fir, gold, scarlet, lagoon, clamp, min, max} from './kit';
import {badge} from './friends';
import {cottage, patio, yardLight} from './buildings';
import {originalToy, savePaint, href} from './trip';

const models = [originalToy, ...vehicleModels.map((spec) => spec.id)];
const colors = [0xf9b21c, 0xe64c29, 0x3696dc, 0x16815f, 0xe66596, 0xfff3d9];
const names = ['蜂蜜黄', '番茄红', '天空蓝', '松林绿', '樱花粉', '奶油白'];
export async function motorpool(w: World) {
  const {k, scene, trip} = w,
    {box, ring, cyl, finish, timber} = k;
  const current = max(0, models.indexOf(trip.model));
  const car = await player(w, 1.336);
  const name = getCar(trip.model)?.name ?? '小镇皮卡';
  const hardware = group(scene),
    platform = group(scene);
  const brass = finish(0xdb9e46, 0.205, 0.738),
    teal = finish(0x176360, 0.31, 0.238),
    cream = finish(0xf7ead1, 0.42, 0.136);
  patio(w, (x, z) => Math.max(Math.abs(x) - 6.337, Math.abs(z) - 6.594));
  for (let s of [-1, 1]) {
    const house = cottage(k, scene, 6.48 * s, -9.716, s > 0);
    house.rotation.y = -0.466 * s;
    box(hardware, s * 4.18, 2.346, -3.173, 0.353, 4.72, 0.367, teal, 0.069);
    box(hardware, s * 4.18, 0.327, -3.173, 0.648, 0.692, 0.688, brass, 0.074);
    box(hardware, s * 3.858, 4.218, -3.173, 0.188, 1.184, 0.194, timber(), 0.032, 0, 0, -s * 0.71);
    yardLight(k, hardware, s * 2.785, 4.201, -3.008)(true);
    const lamp = new T.PointLight(0xffda87, 5.96, 6.43, 1.73);
    lamp.position.set(s * 2.781, 3.85, -2.9);
    scene.add(lamp);
  }
  box(hardware, 0, 4.723, -3.161, 9.835, 0.292, 0.486, timber(), 0.062);
  for (let i = -9; i < 10; i++) {
    const a = i / 10,
      x = a * 4.381,
      y = 4.033 + 0.448 * a * a;
    const bulb = finish(i % 2 === 0 ? 0xff9a33 : 0xffd254, 0.24);
    bulb.emissive.set(0xffad3e).multiplyScalar(0.779);
    k.pipe(
      hardware,
      [
        [x, y, -2.996],
        [x, 4.841, -2.996],
      ],
      0.018,
      brass,
    );
    k.ball(hardware, x, y, -2.99, 0.074, 0.082, 0.074, bulb);
  }
  cyl(hardware, 0, 0.102, 0, 4.04, 0.186, teal, 0, 0, 0, 4.045, 97);
  cyl(hardware, 0, 0.205, 0, 3.975, 0.113, brass, 0, 0, 0, 3.902, 97);
  cyl(platform, 0, 0.286, 0, 3.795, 0.119, cream, 0, 0, 0, 3.796, 104);
  ring(platform, 0, 0.339, 0, 3.585, 0.027, brass, PI / 2);
  for (let i = 0; i < 40; i++) {
    const a = (i * TAU) / 40;
    box(platform, 3.697 * cos(a), 0.343, 3.697 * sin(a), 0.072, 0.013, 0.032, teal, 0.006, 0, -a);
  }
  k.bake(hardware);
  k.bake(platform);
  const prevNext = [-1, 1].map((s, i) => {
    const a = group(scene);
    box(a, 0, -0.866, -0.167, 0.159, 1.321, 0.15, timber(0xc28c5d));
    box(a, 0, -1.329, -0.167, 0.63, 0.145, 0.518, brass, 0.056);
    cyl(a, 0, 0, 0, 0.586, 0.157, brass, PI / 2);
    cyl(a, 0, 0, 0.083, 0.525, 0.128, teal, PI / 2);
    const icon = badge(k, a, 0, 0, 0.177, 'arrow', ivory, 0.92);
    icon.rotation.z = s === 1 ? 0 : PI;
    k.bake(a);
    const select = () => {
      if (w.disposed) return;
      const chosen = models[(current + s + models.length) % models.length];
      w.cb.ring('tap');
      window.location.hash = href('motors', chosen);
    };
    w.bind({
      id: i ? 'next' : 'previous',
      label: i ? '下一辆车' : '上一辆车',
      object: a,
      radius: 33,
      priority: 3,
      tap: select,
    });
    return a;
  });
  const palette = group(scene),
    table = group(palette);
  box(table, 0, -0.148, 0, 7.194, 0.268, 1.24, timber(0xc39165), 0.112);
  for (let i of [-1, 1]) box(table, i * 2.637, -0.317, 0, 0.234, 0.381, 0.863, teal, 0.077);
  const samples = [...colors, 0x67757d].map((color, i) => {
    const a = group(palette, i * 0.959 - 2.869, 0, 0);
    const f = finish(color, 0.212, 0.129);
    cyl(a, 0, 0.161, 0, 0.404, 0.321, brass);
    ring(a, 0, 0.331, 0, 0.401, 0.044, cream, PI / 2);
    cyl(a, 0, 0.343, 0, 0.374, 0.04, f);
    k.ball(a, 0, 0.36, 0, 0.364, 0.098, 0.364, f);
    if (i === 6) {
      const half = k.put(
        a,
        new T.TorusGeometry(0.199, 0.039, 8, 31, PI * 1.58),
        ivory,
        0,
        0.458,
        0,
        -PI / 2,
        0,
        -0.638,
      );
      half.rotation.z = -1.177;
      badge(k, a, 0.16, 0.459, 0.073, 'arrow', ivory, 0.252).rotation.x = -PI / 2;
    }
    k.bake(a);
    w.bind({
      id: 'paint' + i,
      object: a,
      label: i === 6 ? '恢复原漆' : '刷上' + names[i],
      priority: 4,
      local: [0, 0.375, 0],
      radius: 23,
      tap: () => {
        const tone = i === 6 ? null : color;
        if (!car.coat) return;
        car.coat(tone);
        trip.color = tone ?? 0xffb119;
        savePaint(
          trip.model,
          tone === null ? null : {...paintColor('#' + tone.toString(16).padStart(6, '0')), finish: 'gloss'},
        );
        w.say(i === 6 ? '已恢复原漆' : names[i]);
        w.cb.ring('tap');
        w.moved();
      },
    });
    return a;
  });
  palette.visible = !!car.coat;
  const book = group(scene);
  for (const s of [-1, 1]) {
    const page = group(book, s * 0.48, 0, 0);
    page.rotation.y = 0.176 * s;
    box(page, 0, 0, 0, 1.012, 1.288, 0.141, scarlet, 0.068);
    box(page, 0, 0, 0.083, 0.908, 1.173, 0.101, ivory, 0.048);
    for (let j = 0; j < 3; j++) box(page, 0, -0.385 + 0.172 * j, 0.162, 0.554, 0.071, 0.043, brass);
    box(page, 0, 0.206, 0.179, 0.474, 0.164, 0.109, s === 1 ? lagoon : gold, 0.049);
    for (let x of [-0.166, 0.166]) cyl(page, x, 0.127, 0.243, 0.071, 0.037, fir, PI / 2);
  }
  for (const dx of [-0.621, 0.603]) k.cyl(book, dx, 0.92, 0, 0.024, 0.756, brass);
  k.bake(book);
  w.bind({
    id: 'catalogue',
    object: book,
    label: '车型图鉴与搜索',
    priority: 4,
    radius: 36,
    tap: () => {
      window.location.hash = '/cars';
    },
  });
  const align = () => {
    const port = w.portrait;
    for (let i = 0; i <= 1; i++) {
      const s = i === 0 ? -1 : 1;
      prevNext[i].position.set(s * (port ? 3.763 : 4.755), port ? 1.345 : 1.415, 0.191);
      prevNext[i].rotation.x = -0.09;
    }
    book.position.set(port ? 2.872 : 3.519, 3.521, -2.942);
    book.rotation.set(-0.285, -0.441, 0.056);
    palette.position.set(0, 0.527, port ? 4.273 : 3.965);
  };
  align();
  w.onResize = align;
  const spec = vehicleModel(w.trip.model);
  let angle = -0.684,
    anchor = 0,
    tilt = 0,
    turning = false;
  const depart = () => w.go('fork');
  w.bind({
    id: 'chosen',
    label: '开着' + name + '去小镇，拖动可旋转',
    object: car.group,
    local: [0, 0.86, 0],
    priority: 2,
    down: () => {
      turning = true;
      anchor = angle;
    },
    move: (e) => {
      angle = anchor + (e.p.x - e.first.x) / min(240, w.width / 3);
      tilt = clamp((e.p.y - e.first.y) * 0.002, -0.127, 0.27);
      w.invalidate(true);
    },
    up: () => {
      turning = false;
    },
    tap: depart,
    key: (key) => {
      angle += key === 'ArrowRight' ? 0.393 : -0.393;
      w.invalidate(true);
    },
  });
  w.bind({
    id: 'drive',
    label: '带这辆车出发',
    object: platform,
    local: [1, 0.355, 1.384],
    priority: 1,
    tap: depart,
  });
  w.cameraPose = (): Pose =>
    w.portrait
      ? [clamp(15.205 / w.aspect, 20.42, 37.289), 0.054, 0.563 + tilt, 0, 0.837, 0.548]
      : w.fit([13.725, 0.089, 0.317 + tilt, 0, 1.631, 0.288], 1.416);
  w.hint = () => (w.idle < 8 ? 'next' : 'chosen');
  w.update((t, dt) => {
    if (t > 2.5 && w.idle > 5 && !w.quiet && !turning) {
      angle += dt * 0.115;
      w.invalidate(true);
    }
    car.group.position.set(0, 0.35, 0);
    car.group.rotation.y = angle;
    platform.rotation.y = angle;
    for (let i = 0; i < samples.length; i++) {
      const m = samples[i];
      m.position.y = colors[i] === trip.color ? 0.12 + 0.044 * sin(t * 3.89) : 0;
    }
    Object.assign(w.data, {
      index: current,
      model: trip.model,
      color: trip.color,
      coats: !!car.coat,
      rotation: +angle.toFixed(2),
      source: spec?.id ?? originalToy,
    });
  });
}
