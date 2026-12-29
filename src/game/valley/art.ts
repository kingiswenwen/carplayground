import {clue, pattern} from '../../domain/experiments';
import {atelier, relief} from './relief';
import {studioPrint} from './print';
import * as T from 'three';
import type {Mark} from '../../services/storage';
import {paintColors, paintShapes, sampleTrip} from '../playroom/shelf';
import {badge} from './friends';
import {World, type Pose, type Gesture, type Screen} from './world';
import {group, PI, TAU, vec, abs, cos, sin, clamp, damp, max, ivory, gold, scarlet, tile, hypot} from './kit';
import {player} from './motor';
import {patio} from './buildings';

type Impression = Mark & {turn: number};
function valid(m: unknown): m is Impression {
  if (m == null || typeof m !== 'object') return false;
  const a = m as Impression;
  return (
    Number.isFinite(a.x) &&
    a.x >= 0 &&
    a.x <= 1 &&
    Number.isFinite(a.y) &&
    a.y >= 0 &&
    a.y <= 1 &&
    Number.isFinite(a.turn) &&
    paintColors.some((c) => c === a.color) &&
    ['leaf', 'sun', 'star', 'stripe', 'flower'].includes(a.shape)
  );
}
function mark(c: CanvasRenderingContext2D, p: Impression, wide: number, high: number) {
  c.save();
  c.translate(p.x * wide, p.y * high);
  c.rotate(p.turn);
  c.fillStyle = p.color;
  c.globalAlpha = 0.93;
  if (p.shape === 'stripe') {
    for (let j of [-1, 1]) {
      c.beginPath();
      c.roundRect(-7, j * 38 - 9, 14, 18, 2);
      c.fill();
      c.fillRect(6, j * 38 - 2, 4, 6);
    }
  } else if (p.shape === 'flower') {
    for (let i = 0; i < 6; i++) {
      c.rotate(PI / 3);
      c.beginPath();
      c.arc(0, 40, 28, 0, TAU);
      c.fill();
    }
    c.fillStyle = '#ffdc62';
    c.beginPath();
    c.arc(0, 0, 21, 0, TAU);
    c.fill();
  } else if (p.shape === 'sun') {
    c.beginPath();
    c.arc(0, 0, 39, 0, TAU);
    c.fill();
    for (let i = 0; i < 8; i++) {
      c.rotate(PI / 4);
      c.fillRect(-6, 51, 12, 23);
    }
  } else if (p.shape === 'star') {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = (TAU * i) / 10 - PI * 0.5,
        r = i % 2 ? 38 : 74;
      c.lineTo(r * cos(angle), r * sin(angle));
    }
    c.closePath();
    c.fill();
  } else {
    c.beginPath();
    c.moveTo(48, -57);
    c.bezierCurveTo(61, 34, 26, 59, -41, 38);
    c.bezierCurveTo(-89, -36, -5, -55, 48, -57);
    c.fill();
    c.strokeStyle = '#6cbd91';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-61, 62);
    c.lineTo(33, -38);
    c.stroke();
  }
  c.restore();
}
export async function art(w: World) {
  const {scene, k} = w,
    {box, cyl, ring, finish} = k;
  const tracks = w.id === 'A02',
    letter = tracks && w.story.startsWith('ST11'),
    car = await player(w, tracks ? 0.479 : 0.751);
  const route = tracks && !letter;
  const shapes =
    w.id === 'A01'
      ? (['flower', 'star', 'sun'] as const)
      : w.id === 'C01'
        ? (['flower', 'leaf', 'sun'] as const)
        : paintShapes;
  const width = 12.32,
    height = 6.97,
    thickness = 0.731;
  patio(w, () => -2, true);
  const worktop = group(scene),
    paper = group(worktop);
  for (let i = 0; i < 9; i++)
    box(
      worktop,
      0,
      0.361,
      (i - 4) * 1.391,
      15.716,
      0.433,
      1.377,
      k.timber(i % 2 ? 0xcd8b5d : 0xd39760),
      0.045,
    );
  box(worktop, 0, 0.472, 0, 13.882, 0.286, 8.541, finish(0x1c7566), 0.124);
  box(worktop, 0, 0.668, 0, width + 0.067, 0.103, height + 0.087, 0xf3ddaa, 0.051);
  const adjustDesk = atelier(w, worktop);
  const overlay = group(worktop);
  const raise = relief(w, overlay, width, height, thickness);
  const entries: Impression[] = Array.isArray(w.state.marks) ? w.state.marks.filter(valid).slice(-300) : [];
  const paperTone = w.id === 'C01' ? '#b4dd83' : tracks ? '#e4f6ef' : '#fff1d2';
  const ground = (c: CanvasRenderingContext2D, wid: number, hei: number) => {
    c.fillStyle = paperTone;
    c.fillRect(0, 0, wid, hei);
    if (w.id === 'C01') {
      c.fillStyle = '#aed581';
      for (let j = 0; j < 11; j++)
        for (let t = 0; t < 7; t++) if ((j + t) % 2 === 0) c.fillRect(j * 144, t * 144, 144, 144);
    } else if (!tracks) {
      c.strokeStyle = '#e5bc76';
      c.lineWidth = 6;
      c.setLineDash([22, 16]);
      c.strokeRect(23, 23, wid - 46, hei - 46);
      c.setLineDash([]);
    }
  };
  const map = tile(1536, 870, (c, wid, hei) => {
    ground(c, wid, hei);
    for (const p of entries) mark(c, p, wid, hei);
  });
  raise(entries);
  map.generateMipmaps = true;
  k.keep(map);
  const draw = (map.image as HTMLCanvasElement).getContext('2d')!;
  const paint = new T.MeshStandardMaterial({map, roughness: 0.91});
  const sheet = k.put(paper, new T.PlaneGeometry(width, height), paint, 0, thickness, 0, -PI / 2);
  sheet.castShadow = false;
  for (let i of [-1, 1])
    box(worktop, i * 5.523, 0.75, -3.384, 0.887, 0.017, 0.26, 0xe9b366, 0.008, 0, 0.291 * i);
  let ink = Math.round(w.read('ink', letter ? -1 : 0, letter ? -1 : 2));
  let x = w.read('x', tracks ? -1.341 : 0.326, -5.11, 5.11),
    z = w.read('z', 0, -2.61, 2.61),
    yaw = w.read('yaw', 0.156, -PI, PI);
  let last: number | undefined,
    flash = -10,
    pressed = -1,
    selected = 0,
    dirty = w.state.dirty === true,
    busy = false,
    printed = Math.round(w.read('printed', 0, 0, 3));
  let prev = vec(),
    stampAt = -5,
    stampIndex = 0,
    stampNear = vec(),
    gesture: Impression[] = [];
  if (dirty && entries.length) w.cb.dirty();
  const pots = paintColors.slice(0, letter ? 2 : 3).map((c, i) => {
    const g = group(scene),
      col = Number.parseInt(c.slice(1), 16),
      lid = group(g);
    const metal = finish(0xb27c34, 0.27, 0.613);
    cyl(g, 0, -0.062, 0, 0.731, 0.23, k.timber());
    ring(g, 0, 0.085, 0, 0.648, 0.081, metal, PI / 2);
    cyl(lid, 0, 0.118, 0, 0.572, 0.111, finish(col, 0.196, 0.213), 0, 0, 0, 0.572, 42);
    if (shapes[i] === 'flower') {
      for (let j = 0; j < 6; j++) {
        const a = (j * PI) / 3;
        cyl(lid, 0.218 * cos(a), 0.194, 0.218 * sin(a), 0.14, 0.04, ivory);
      }
      cyl(lid, 0, 0.22, 0, 0.121, 0.04, 0xffc52b);
    } else
      badge(k, lid, 0, 0.193, 0, shapes[i] as 'star' | 'leaf' | 'sun', ivory, 0.736).rotation.x = -PI / 2;
    k.ao(g, 0, -0.132, 0, 2.144, 2.058, 0.63);
    const tool = group(g);
    const handle = finish(col, 0.355, 0.06);
    cyl(tool, 0, 0.143, 0.632, 0.135, 0.804, handle, 0, 0, 0.061, 0.161, 18);
    k.ball(tool, -0.018, 0.527, 0.624, 0.17, 0.111, 0.169, handle);
    if (tracks) tool.visible = false;
    return {g, lid, col, tool};
  });
  const camera = group(scene);
  const chrome = finish(0xc8c2b2, 0.241, 0.678);
  box(camera, 0, 0.583, 0, 1.621, 1.182, 0.693, finish(0x14594f), 0.113);
  box(camera, 0, 1.171, 0, 1.68, 0.237, 0.792, chrome, 0.094);
  box(camera, -0.093, 1.363, -0.016, 0.687, 0.299, 0.584, 0x344446, 0.067);
  cyl(camera, 0.578, 1.334, 0.012, 0.161, 0.144, scarlet);
  for (const [i, r] of [0.499, 0.412, 0.337, 0.266].entries())
    cyl(
      camera,
      0.062,
      0.595,
      0.361 + i * 0.074,
      r,
      0.133,
      i === 3 ? finish(0x103246, 0.07, 0.489) : i % 2 === 0 ? chrome : 0x1c262e,
      PI / 2,
    );
  k.ball(camera, -0.068, 0.717, 0.664, 0.074, 0.074, 0.032, ivory);
  for (let j = 0; j < 9; j++)
    box(camera, -0.557 + j * 0.041, 0.591, 0.37, 0.019, 0.673, 0.068, 0x0a4153, 0.009, 0, 0, 0, 1);
  ring(camera, 0.067, 0.593, 0.667, 0.253, 0.036, finish(0x4084a4));
  const gleam = k.halo(camera, 0.024, 1.224, 0.43, 4.271, 0xffffdd, 0.893);
  const undo = group(scene);
  cyl(undo, 0, 0.047, 0, 0.448, 0.169, finish(0xdd5a35), PI / 2);
  badge(k, undo, 0, 0.066, 0.116, 'arrow', ivory, 0.64).rotation.z = PI;
  const card = group(scene);
  card.visible = w.id === 'A01';
  for (const i of [-1, 1]) {
    box(
      card,
      0.071 * i,
      0.131,
      0.062 * i,
      1.657,
      0.047,
      1.372,
      i === 1 ? 0xefc280 : ivory,
      0.021,
      0,
      -0.064 * i,
    );
  }
  const stamp = group(scene);
  cyl(stamp, 0, 0.073, 0, 0.645, 0.144, finish(0x593e22));
  cyl(stamp, 0, 0.285, 0, 0.579, 0.353, k.timber());
  cyl(stamp, 0, 0.558, 0, 0.154, 0.561, 0x823d21);
  k.ball(stamp, 0, 0.815, 0, 0.341, 0.185, 0.34, finish(scarlet));
  ring(stamp, 0, 0.211, 0, 0.557, 0.052, chrome, PI / 2);
  stamp.visible = false;
  const align = () => {
    const tall = w.portrait;
    worktop.rotation.y = tall ? PI / 2 : 0;
    adjustDesk(tall);
    const z = tall ? 7.608 : 4.744;
    pots.forEach(({g}, i) => {
      if (letter) g.position.copy(worktop.localToWorld(vec(i ? 2.463 : -2.42, 0.739, i ? 1.304 : -1.193)));
      else g.position.set((tall ? -3.543 : -4.814) + i * (tall ? 1.991 : 2.458), 0.791, z);
    });
    camera.position.set(tall ? 3.147 : 4.416, 0.726, z);
    camera.rotation.x = -0.76;
    camera.scale.setScalar(tall ? 0.849 : 1);
    camera.rotation.y = tall ? -0.281 : -0.332;
    undo.rotation.x = -1.062;
    undo.position.set(tall ? 2.991 : 1.899, 0.816, tall ? -7.052 : 4.835);
    card.position.set(tall ? -1.921 : 5.737, 0.724, tall ? -7.143 : -4.824);
  };
  align();
  w.onResize = align;
  const penAt = (q: Screen) => {
    const p = worktop.worldToLocal(w.ground(q, thickness));
    return vec(clamp(p.x, -5.158, 5.158), thickness, clamp(p.z, -2.622, 2.622));
  };
  function redraw() {
    ground(draw, 1536, 870);
    raise(entries);
    for (const p of entries) mark(draw, p, 1536, 870);
    map.needsUpdate = true;
  }
  // Use the same marks for ink, goals, save and undo. No second, stale score.
  const waypoint = route
    ? [-1, 1].map((side) => {
        const u = side * 4.05,
          v = side * (w.round % 2 === 0 ? 1.77 : -1.77);
        const target = group(worktop, u, thickness + 0.072, v);
        ring(target, 0, 0, 0, 0.63, 0.066, finish(0x155767), PI / 2);
        const star = badge(k, target, 0, 0.03, 0, 'star', gold, 0.84);
        star.rotation.x = -PI / 2;
        return {u, v, star, target};
      })
    : [];
  let reached = 0,
    repeated = false;
  function inspect() {
    if (letter) {
      printed = entries.reduce((mask, p) => mask | (p.color === paintColors[0] ? 1 : 2), 0);
      w.clues(clue('flag', !!(printed & 1)), clue('flag', !!(printed & 2)));
      w.cb.coach(printed === 3 ? 'bothInk' : printed ? 'firstInk' : 'ink');
    } else if (route) {
      const hits = waypoint.map(({u, v, star}) => {
        const hit = entries.some((p) => hypot((p.x - 0.5) * width - u, (p.y - 0.5) * height - v) < 0.94);
        star.visible = hit;
        return hit;
      });
      reached = hits.filter(Boolean).length;
      w.clues(...hits.map((hit) => clue('flag', hit)));
      w.cb.coach(reached === 2 ? 'pointsDone' : reached ? 'missedPoint' : 'makeRoad');
      if (w.challenge)
        w.cb.mission(['推车，让轮印穿过两个圈', '还差一个圈，接着画', '连好两个圈了，点相机保存'][reached]);
    } else {
      const run = pattern(entries);
      const end = entries.findIndex(
        (_, i) =>
          i >= 3 &&
          entries[i].shape === entries[i - 2].shape &&
          entries[i - 1].shape === entries[i - 3].shape &&
          entries[i].shape !== entries[i - 1].shape,
      );
      repeated = end >= 0;
      const ordered = w.challenge && repeated
        ? entries.slice(end - 3, end + 1)
        : entries.slice(-Math.min(run.length, 4));
      if (w.challenge)
        w.cb.mission(
          repeated ? '花边接好了，点相机保存'
            : run.length === 3 ? '再盖一次第二种图案'
              : run.length === 2 ? '再按同样的顺序盖两下'
                : run.length === 1 ? '换一种图案，接着盖' : '选两种印章，轮流盖四下',
        );
      w.clues(
        ...Array.from({length: 4}, (_, i) => {
          const icon = ordered[i]?.shape;
          return clue(
            icon === 'flower' || icon === 'star' || icon === 'leaf' || icon === 'sun' ? icon : 'question',
            !!icon,
            i === ordered.length,
          );
        }),
      );
      w.cb.coach(
        repeated
          ? 'patternDone'
          : run.length === 3
            ? 'patternNext'
            : run.length === 2
              ? 'patternPair'
              : entries.length > 1
                ? 'patternSame'
                : entries.length
                  ? 'twoStamps'
                  : 'studio',
      );
    }
    Object.assign(w.data, {reached, repeated, printed, marks: entries.length});
  }
  inspect();
  const make = (px: number, pz: number, shape: Mark['shape'], color: number, angle: number) => {
    const a = {
      x: clamp(px / width + 0.5, 0.031, 0.969),
      y: clamp(pz / height + 0.5, 0.048, 0.952),
      color: paintColors[color],
      shape,
      turn: angle,
    };
    entries.push(a);
    if (entries.length > 300) {
      entries.shift();
      redraw();
    } else {
      mark(draw, a, 1536, 870);
      raise(entries);
    }
    map.needsUpdate = true;
    dirty = true;
    w.cb.dirty();
    w.moved();
    if (!tracks) inspect();
  };
  function paintTo(to: T.Vector3, tap = false) {
    if (!tracks) {
      stampAt = w.time;
      stampIndex = ink;
      stampNear.copy(worktop.localToWorld(to.clone()));
      make(to.x, to.z, shapes[ink], ink, 0);
      w.cb.ring('wood');
      return;
    }
    const dx = to.x - x,
      dz = to.z - z,
      meters = hypot(dx, dz),
      steps = Math.ceil(meters / 0.111);
    const sx = x,
      sz = z;
    if (meters > 0.041) yaw = Math.atan2(-dz, dx);
    for (let i = 1; i <= max(1, steps); i++) {
      const f = i / max(1, steps);
      x = sx + dx * f;
      z = sz + dz * f;
      if (letter) {
        const zone = [
          [-2.42, -1.193],
          [2.463, 1.304],
        ].findIndex(([u, v]) => hypot(u - x, v - z) < 0.822);
        if (zone !== -1) {
          ink = zone;
          continue;
        }
      }
      if (
        ink >= 0 &&
        (last === undefined || prev.distanceToSquared(vec(x, 0, z)) > 0.038 || (tap && i === steps))
      ) {
        const radius = 0.538;
        make(x - cos(yaw) * radius, z + sin(yaw) * radius, 'stripe', ink, -yaw);
        prev.set(x, 0, z);
        last = w.time;
      }
    }
    inspect();
    w.moved();
  }
  const drawStroke = (e: Gesture) => paintTo(penAt(e.p));
  const sheetDown = () => {
    last = undefined;
    gesture = entries.slice();
  };
  const stopStroke = (e: Gesture, cancelled: boolean) => {
    if (cancelled) {
      entries.splice(0, entries.length, ...gesture);
      redraw();
      inspect();
    } else if (!e.drag) paintTo(penAt(e.p), true);
    last = undefined;
  };
  function keyMove(key: string) {
    const dx = key === 'ArrowRight' ? 0.495 : key === 'ArrowLeft' ? -0.495 : 0,
      dz = key === 'ArrowUp' ? -0.495 : key === 'ArrowDown' ? 0.495 : 0;
    // The mesh is updated on the next frame. Start from the last input so
    // repeated keys accumulate even when several arrive before that frame.
    const current = worktop.localToWorld(vec(x, thickness, z));
    const v = worktop.worldToLocal(current.add(vec(dx, 0, dz)));
    paintTo(vec(clamp(v.x, -5.123, 5.123), thickness, clamp(v.z, -2.61, 2.61)), true);
  }
  w.bind({
    id: 'paper',
    label: tracks ? '推车画轮印' : '盖图章',
    object: paper,
    priority: 1,
    local: [0, 0.83, 0],
    down: sheetDown,
    move: (e) => {
      if (tracks) drawStroke(e);
    },
    up: (e, c) => {
      if (e.drag && !tracks && !c) drawStroke(e);
      stopStroke(e, c);
    },
    activate: () => {
      if (tracks) return keyMove(x < 4.8 ? 'ArrowRight' : 'ArrowLeft');
      // Keep all four stamps in the spoken pattern visible, left to right.
      const column = entries.length % 4;
      const row = Math.floor(entries.length / 4) % 3;
      paintTo(vec((column - 1.5) * 2.45, thickness, (row - 1) * 1.95), true);
    },
    key: keyMove,
  });
  w.bind({
    id: 'pen',
    label: tracks ? '推着小车画线' : '摆放小车',
    object: car.group,
    local: [0, 1, 0],
    priority: 2,
    down: sheetDown,
    move: (e) => {
      if (tracks) drawStroke(e);
      else {
        const a = penAt(e.p);
        x = a.x;
        z = a.z;
        w.moved();
      }
    },
    up: (e, c) => {
      if (tracks) stopStroke(e, c);
    },
    key: keyMove,
  });
  // A tap and a keyboard activation follow the same continuous path as a drag.
  // The marks, not the button press, decide whether the tyre crossed the ring.
  if (w.challenge) waypoint.forEach(({u, v, target, star}, i) => {
    const visit = () => paintTo(vec(u, thickness, v), true);
    w.bind({
      id: 'circle' + i,
      label: '推车穿过第' + (i + 1) + '个圈',
      object: target,
      enabled: () => !star.visible,
      priority: 2,
      down: sheetDown,
      move: drawStroke,
      up: (e, cancelled) => {
        if (cancelled || e.drag) stopStroke(e, cancelled);
        else visit();
      },
      activate: visit,
    });
  });
  pots.forEach(({g}, i) => {
    w.bind({
      id: 'ink' + i,
      object: g,
      label:
        '蘸' +
        ['珊瑚红', '湖蓝', '金黄'][i] +
        (tracks ? '颜料' : {flower: '花朵', star: '星星', leaf: '树叶', sun: '太阳'}[shapes[i]] + '图章'),
      radius: 31,
      priority: 3,
      down: () => {
        pressed = i;
        ink = i;
      },
      move: (e) => {
        if (!tracks) {
          stampAt = w.time;
          stampNear.copy(w.ground(e.p, thickness));
          stampIndex = i;
        }
      },
      up: (e, c) => {
        pressed = -1;
        if (!c && e.drag) {
          paintTo(penAt(e.p), true);
        }
      },
      tap: () => {
        ink = i;
        w.cb.ring('tap');
        w.moved();
        if (letter) {
          x = i ? 2.463 : -2.42;
          z = i ? 1.304 : -1.193;
        }
      },
    });
  });
  const snap = async () => {
    if (!entries.length || busy) return;
    busy = true;
    flash = w.time;
    let proof: string | undefined;
    try {
      proof = studioPrint(w, worktop, car, map.image, tracks);
    } catch {
      /* Preserve the editable marks even on a GPU readback failure. */
    }
    const snapshot = entries.slice();
    const ok = await w.cb.save(
      sampleTrip(entries, 100).map(({x, y, shape, color}) => ({x, y, shape, color})),
      proof,
    );
    busy = false;
    if (w.disposed) return;
    if (ok) {
      if (snapshot.length !== entries.length || snapshot.some((p, i) => entries[i] !== p)) return;
      dirty = false;
      w.cb.ring('snap');
      inspect();
      const qualifies = letter ? printed === 3 : route ? reached === 2 : repeated;
      if (qualifies || (!w.story && !w.challenge)) {
        if (letter) w.fact = entries[0].color === paintColors[0] ? 'firstRed' : 'firstTeal';
        else if (!tracks && repeated) w.fact = 'repeatPattern';
        else if (tracks)
          w.fact = entries.some((p) => Math.abs(Math.sin(p.turn - entries[0].turn)) > 0.39)
            ? 'bent'
            : 'straight';
        if (!w.story) w.cb.coach('savedArt');
        if (w.finished) w.cb.done('相机拍下了作品');
        else w.done('相机拍下了作品');
      } else {
        w.cb.coach(letter ? 'finishInk' : route ? 'finishRoad' : w.challenge ? 'studio' : 'stampAgain');
        if (w.challenge) w.cb.mission(route ? '画存好了，连上两个圈再拍' : '画存好了，轮流盖四下再拍');
        w.say('画已经保存，还可以接着画');
      }
      w.moved();
    } else {
      w.cb.coach('saveMiss');
      if (w.challenge) w.cb.mission('画还在，再点一次相机');
      w.say('这次拍照没有保存，请再按相机');
    }
  };
  w.bind({
    id: 'camera',
    object: camera,
    label: '拍照保存作品',
    priority: 3,
    radius: 35,
    local: [0, 0.677, 0.151],
    enabled: () => !!entries.length,
    tap: () => void snap(),
  });
  w.bind({
    id: 'undo',
    object: undo,
    label: '撤回最后的画印',
    priority: 4,
    enabled: () => !!entries.length,
    tap: () => {
      entries.splice(max(0, entries.length - (tracks ? 9 : 1)));
      redraw();
      inspect();
      w.cb.dirty();
      dirty = true;
      w.moved();
    },
  });
  w.hint = () => {
    if (w.challenge && route && reached < 2) return 'circle' + waypoint.findIndex(({star}) => !star.visible);
    if (!entries.length) return letter ? 'ink0' : tracks ? 'pen' : 'paper';
    if (letter && printed !== 3) return printed === 1 ? 'ink1' : 'ink0';
    if (route && reached !== 2) return 'pen';
    if (!tracks && !repeated) {
      const next = pattern(entries).next;
      const item = next
        ? shapes.findIndex((s) => s === next)
        : (shapes.findIndex((s) => s === entries.at(-1)!.shape) + 1) % 3;
      return ink === item ? 'paper' : 'ink' + item;
    }
    return 'camera';
  };
  w.captureState = () => ({x, z, yaw, ink, printed, marks: entries, dirty});
  w.cameraPose = (): Pose =>
    w.portrait
      ? [clamp(15.52 / w.aspect, 25.36, 46.52), 0.019, 0.937, 0, 0.907, 1.24]
      : w.fit([19.516, 0.121, 0.817, 0, 1.021, 0.873], 1.381, 1.744);
  w.update((t, dt) => {
    const final = worktop.localToWorld(vec(x, thickness + 0.004, z));
    car.place(final.x, final.z, worktop.rotation.y + yaw, final.y);
    const f = clamp((t - stampAt) / 0.474, 0, 1);
    stamp.visible = !tracks && f < 1;
    if (stamp.visible) {
      stamp.position.copy(stampNear);
      stamp.position.y = thickness + 0.862 * abs(2 * f - 1);
      (stamp.children[3] as T.Mesh).material = k.finish(pots[stampIndex].col, 0.273);
    }
    selected = damp(selected, pressed >= 0 ? 1 : 0, 11, dt);
    pots.forEach(({lid}, i) => {
      lid.position.y = damp(lid.position.y, ink === i ? 0.173 + selected * 0.048 : 0, 16, dt);
    });
    gleam.visible = t - flash < 0.235;
    camera.scale.setScalar((w.portrait ? 0.85 : 1) * (t - flash < 0.171 ? 0.86 : 1));
    undo.visible = !!entries.length;
    Object.assign(w.data, {marks: entries.length, ink, printed, dirty, flash, busy});
  });
}
