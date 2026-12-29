import {clue} from '../../domain/experiments';
import * as T from 'three';
import {wetDeck} from './waterworks';
import {bathhouse, sponge, sprayer} from './bay';
import {group, PI, TAU, cos, sin, vec, abs, damp, min, max, clamp, ivory} from './kit';
import {player} from './motor';
import {makeDirt, type DirtState} from './stains';
import {type Gesture, World, shortAngle, type Pose, type Screen} from './world';
import {clearMotion} from './routines';

const washTasks = [
  {step: 0, tool: 1, message: '用花洒淋湿全车'},
  {step: 1, tool: 0, message: '用海绵擦出泡泡'},
  {step: 2, tool: 1, message: '用花洒冲掉泡泡'},
  {step: 3, tool: -1, message: '点毛巾擦干小车'},
] as const;

// Advance the whole car together. The least-washed mark dictates the next
// step after a tap, partial stroke or reload.
function washTask(stages: readonly DirtState[]) {
  return washTasks[Math.min(...stages)];
}

export async function wash(w: World) {
  const {k, scene} = w;
  const bay = bathhouse(w);
  const car = await player(w, 1.286);
  const floor = 0.326;
  car.place(0, 0, 0, floor);
  const previous = w.state.dirt;
  const stages: DirtState[] = Array.from({length: 12}, (_, i) => {
    const q = Array.isArray(previous) ? previous[i] : 0;
    return q === 1 || q === 2 || q === 3 ? q : 0;
  });
  // A rinsed body waits for the cloth, even across pause and refresh.
  if (!w.finished && !w.state.rinsed && !stages.some(n => n !== 3)) stages.fill(0);
  const mud = makeDirt(k, car, stages);
  wetDeck(w, car, stages);
  const pad = sponge(k, scene),
    head = sprayer(k, scene),
    hose = head.g;
  const tools = [pad, hose],
    stands = [group(scene), group(scene)];
  const metal = k.finish(0xd49737, 0.266, 0.626);
  for (const [i, g] of stands.entries()) {
    k.box(g, 0, -0.761, -0.326, 0.354, 1.874, 0.348, k.timber(), 0.08);
    k.box(g, 0, -0.481, -0.279, 1.373, 0.18, 0.517, metal, 0.071);
    k.box(g, 0, -0.16, -0.477, 1.29, 1.397, 0.172, k.finish(0x196d66, 0.31, 0.46), 0.082);
    k.box(g, 0, -1.551, -0.317, 0.842, 0.236, 0.855, metal, 0.051);
    if (i === 1) k.cyl(g, 0.22, -0.844, -0.034, 0.117, 0.353, metal, PI / 2);
    k.bake(g);
  }
  const dial = group(scene);
  k.cyl(dial, 0, 0, 0, 0.398, 0.143, k.finish(0x13756d), PI / 2);
  k.ring(dial, 0, 0, 0.076, 0.376, 0.039, metal);
  const arc = k.put(
    dial,
    new T.TorusGeometry(0.207, 0.031, 8, 28, PI * 1.58),
    ivory,
    0,
    0,
    0.111,
    0,
    0,
    -1.152,
  );
  arc.rotation.z = -1.143;
  k.cyl(dial, 0.144, -0.144, 0.119, 0.084, 0.146, ivory, 0, 0, -0.54, 0, 4);
  k.bake(dial);
  const foam = group(scene),
    bubbleGeo = new T.SphereGeometry(1, 11, 7);
  const dropMaterial = k.keep(
    new T.MeshStandardMaterial({
      color: 0xa6edff,
      roughness: 0.16,
      metalness: 0.18,
      transparent: true,
      opacity: 0.845,
    }),
  );
  const foamMaterial = k.keep(
    new T.MeshPhysicalMaterial({
      color: 0xf5ffff,
      roughness: 0.128,
      transparent: true,
      opacity: 0.74,
      clearcoat: 0.74,
      depthWrite: false,
    }),
  );
  const glint = k.keep(new T.MeshBasicMaterial({color: 0xfdf8e7, transparent: true, opacity: 0.83}));
  const balls = Array.from({length: 36}, () => {
    const m = k.put(foam, bubbleGeo, foamMaterial);
    m.visible = false;
    m.castShadow = false;
    return {m, life: 0, r: 0, v: vec()};
  });
  const water = new T.InstancedMesh(bubbleGeo, dropMaterial, 84);
  water.frustumCulled = false;
  water.visible = false;
  scene.add(water);
  const drops = new T.Object3D(),
    up = vec(0, 1, 0);
  const direction = vec();
  const spark = group(scene);
  for (let j = 0; j < 12; j++) {
    const a = (j * TAU) / 12;
    const q = k.put(
      spark,
      new T.OctahedronGeometry(),
      glint,
      3.22 * cos(a),
      1.778 + sin(a) * 1.39,
      0.759 + 0.33 * cos(a),
    );
    q.scale.set(0.078, 0.156, 0.057);
    q.castShadow = false;
  }
  spark.visible = false;
  let selected = -1,
    held = -1,
    last = -1,
    until = -1,
    rotation = w.read('rotation', 0, -6.3, 6.3),
    heading = rotation,
    dragYaw = 0,
    dragging = false,
    touched = false,
    toolTarget = -1,
    ending = -10;
  let spotPoint = vec(),
    freePoint = vec(),
    moving = false,
    liveContact = false,
    previousPoint: T.Vector3 | undefined;
  const wet = () => stages.filter((n) => n === 1).length,
    soap = () => stages.filter((n) => n === 2).length,
    clean = () => stages.filter((n) => n === 3).length;
  const fromHook = (i: number) => {
    if (w.portrait) {
      const u = i === 0 ? -2.076 : 2.076;
      return vec(u * cos(0.181) + 4.817 * sin(0.181), 1.205, 4.817 * cos(0.181) - u * sin(0.181));
    }
    return vec(i === 0 ? -3.796 : 3.863, i === 0 ? 1.613 : 1.892, 1.071);
  };
  const floorSpin = () => {
    if (w.portrait) return vec(0.926, 1.061, 5.15);
    return vec(1.217, 0.599, 3.276);
  };
  function spritz(point: T.Vector3, suds: boolean) {
    const r = k.random;
    for (let j = 0; j < (w.quiet ? 1 : 5); j++) {
      const b = balls.find((n) => n.life <= 0);
      if (!b) break;
      b.m.visible = true;
      b.m.material = suds ? foamMaterial : dropMaterial;
      b.m.position.copy(point);
      b.v.set((r() - 0.5) * 1.526, suds ? 0.39 + r() * 1.26 : 0.42 + r() * 0.67, (r() - 0.24) * 1.4);
      b.r = suds ? 0.059 + r() * 0.091 : 0.029 + r() * 0.042;
      b.life = suds ? 0.837 : 0.476;
    }
  }
  const beads = mud.contacts.map((point, i) => {
    const drop = k.put(car.group, bubbleGeo, dropMaterial);
    drop.position.copy(point).addScaledVector(mud.normals[i], 0.025);
    drop.scale.setScalar(0.086);
    drop.visible = false;
    return drop;
  });
  const cloth = group(car.group);
  k.box(cloth,0,0,0,1.05,0.14,0.74,0xffbf39,0.06);
  k.box(cloth,0.29,0.075,0,0.09,0.012,0.69,ivory);
  cloth.visible = false;
  let wiping = -1;
  w.dryCar = () => {
    if (w.finished || clean() !== 12 || wiping >= 0) return;
    release();
    wiping = w.time;
    w.cb.washPhase('drying');
    w.cb.ring('rub');
    w.moved();
  };
  const refresh = () => {
    const count = clean();
    const task = w.challenge ? washTask(stages) : undefined;
    if (task) {
      w.cb.mission(`${task.step + 1} / 4　${task.message}`);
      w.data.step = task.step;
    }
    // Four visible groups correspond to the four panels a tap can wash.
    w.clues(
      ...[0, 3, 6, 9].map((i) => {
        const states = stages.slice(i, i + 3),
          clear = states.every((n) => n === 3);
        if (task && task.step < 3) {
          const done = states.every(n => n > task.step);
          return clue(task.step === 1 ? 'soap' : task.step === 2 ? 'shine' : 'waterDrop',
            done, !done && states.some(n => n > task.step));
        }
        return clue(clear ? 'shine' : states.includes(2) ? 'soap' : 'waterDrop', clear, states.includes(1));
      }),
    );
    if (!w.challenge) w.trip.mud = 1 - count / 12;
    Object.assign(w.data, {
      wet: wet(),
      foam: soap(),
      clean: count,
      spots: [...stages],
      tool: selected,
      rotation: Math.round(rotation * 100) / 100,
    });
    w.moved();
    w.cb.washPhase(w.finished ? 'done' : count === 12 ? 'cloth' : soap() + count === 12 ? 'rinse' : 'soap');
    if (count === 12 && !w.finished) {
      w.data.dry = false;
      for (const bead of beads) bead.visible = true;
      heading = rotation + shortAngle(-0.338 - rotation);
    }
  };
  function dab(i: number, tool: number) {
    if (i < 0 || tool < 0 || stages[i] === 3) return;
    if (w.challenge) {
      const task = washTask(stages);
      if (tool !== task.tool || stages[i] !== task.step) return;
    }
    if (!mud.apply(i, tool === 0)) return;
    w.remember(tool === 0 ? 'soapFirst' : 'wetFirst');
    if (!w.challenge)
      w.cb.coach(tool === 0 ? 'soap' : stages[i] === 1 ? 'waterOnly' : clean() >= 9 ? 'washBack' : 'rinse');
    spritz(car.group.localToWorld(mud.contacts[i].clone()), tool === 0);
    if (tool === 0) w.say('揉出泡沫了');
    else if (stages[i] === 1) w.say(w.challenge ? '这块泥湿了' : '泥打湿了，试试海绵');
    else w.say('露出车漆了');
    w.cb.ring(tool === 0 ? 'rub' : 'water');
    refresh();
  }
  function direct(i: number, tool: number, swipe = [i]) {
    if (i < 0 || tool < 0 || w.finished) return;
    toolTarget = i;
    selected = tool;
    last = tool;
    spotPoint.copy(car.group.localToWorld(mud.contacts[i].clone()));
    liveContact = true;
    touched = true;
    moving = true;
    until = w.time + 0.514;
    swipe.forEach((idx, n) =>
      w.later(0.095 + n * 0.111, () => {
        if (held !== -1 || toolTarget !== i) return;
        spotPoint.copy(car.group.localToWorld(mud.contacts[idx].clone()));
        dab(idx, tool);
      }),
    );
  }
  // A screen-space assist must never reach through the chassis. A wheel seen
  // on the other side can only be cleaned by turning the table.
  const exposed = (idx: number) => {
    const surface = car.group.localToWorld(mud.contacts[idx].clone());
    const n = mud.normals[idx].clone().transformDirection(car.group.matrixWorld);
    return n.dot(w.camera.position.clone().sub(surface).normalize()) > 0.08;
  };
  const nearest = (q: Screen) => {
    let d = Infinity,
      n = -1;
    const step = w.challenge ? washTask(stages).step : undefined;
    for (let i = 0; i < 12; i++) {
      if (step !== undefined && stages[i] !== step) continue;
      if (!exposed(i) || stages[i] === 3 || (selected === 0 && stages[i] === 2)) continue;
      const p = w.screen(mud.marks[i].origin);
      const rad = Math.hypot(q.x - p.x, q.y - p.y);
      if (rad < d) {
        d = rad;
        n = i;
      }
    }
    return {d, n};
  };
  function scrubAt(p: Screen) {
    if (held < 0 || w.finished) return;
    const ray = w.cast(p),
      hit = ray.intersectObjects(mud.surfaces, false)[0];
    const tip = nearest(p);
    touched = liveContact = false;
    if (hit) {
      spotPoint.copy(hit.point);
      const local = car.group.worldToLocal(hit.point.clone());
      const candidates = mud.nearest(local, w.gentle ? 0.671 : 0.467, held === 0);
      // Interpolate contacts on the surface to avoid holes in fast touch strokes.
      if (previousPoint && previousPoint.distanceTo(local) < 1.4 * mud.unit) {
        for (const i of mud.nearest(previousPoint.lerp(local, 0.5), 0.43, held === 0))
          if (!candidates.includes(i)) candidates.push(i);
      }
      previousPoint = local;
      for (const i of candidates) dab(i, held);
      liveContact = touched = true;
    } else if (tip.n >= 0 && tip.d < max(13, min(31, w.width * 0.049))) {
      spotPoint.copy(car.group.localToWorld(mud.contacts[tip.n].clone()));
      previousPoint = mud.contacts[tip.n].clone();
      dab(tip.n, held);
      liveContact = touched = true;
    } else {
      previousPoint = undefined;
      const focus = car.group.position.clone().add(vec(0, 1.114, 0));
      const depth = focus.project(w.camera).z;
      freePoint.set((2 * p.x) / w.width - 1, 1 - (2 * p.y) / w.height, depth);
      freePoint.unproject(w.camera);
      freePoint.y = max(0.812, freePoint.y);
      spotPoint.copy(freePoint);
      moving = true;
    }
    w.invalidate(true);
  }
  let pendingPass = 0;
  // The challenge adds four soaking strokes to the eight original ones.
  // Recheck the actual surface when each stroke finishes, even on slow frames.
  const queuedTools: number[] = [];
  const release = () => {
    queuedTools.length = 0;
    pendingPass++;
    held = -1;
    dragging = false;
    liveContact = false;
    touched = false;
    previousPoint = undefined;
    moving = false;
    until = -1;
    toolTarget = -1;
    w.moved();
  };
  const take = (tool: number) => {
    queuedTools.length = 0;
    pendingPass++;
    selected = held = last = tool;
    moving = true;
    touched = false;
    until = -1;
    toolTarget = -1;
    spotPoint.copy(tools[tool].position);
    heading = rotation;
    w.cb.ring('tap');
  };
  const choose = (tool: number) => {
    selected = tool;
    last = tool;
    const task = w.challenge ? washTask(stages) : undefined;
    if (task && task.tool !== tool) {
      w.say(task.message);
      w.cb.ring('stop');
      return;
    }
    // Four short strokes follow the body panels, starting with the visible door.
    const passes = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [9, 10, 11],
    ];
    const action = task
      ? passes.map(a => a.filter(i => stages[i] === task.step))
      : tool === 0
        ? passes.map((a) => a.filter((i) => stages[i] < 2))
        : passes.map((a) => a.filter((i) => stages[i] === 2));
    const next =
      action.find((a) => a.length) ||
      (tool === 1 ? passes.map((a) => a.filter((i) => stages[i] === 0)).find((a) => a.length) : undefined);
    if (!next) return;
    const panel = Math.floor(next[0] / 3);
    const turn = shortAngle((-panel * PI) / 2 - rotation);
    const delay = w.quiet ? 0 : Math.abs(turn) / 5.94;
    heading = rotation + turn;
    const pass = ++pendingPass;
    toolTarget = next[0];
    if (w.quiet) {
      rotation = heading;
      car.group.rotation.y = rotation;
      mud.sync();
    }
    w.later(delay, () => {
      if (pass === pendingPass && held === -1) direct(next[0], tool, next);
    });
  };
  const continueWashing = () => {
    while (toolTarget < 0 && queuedTools.length && !w.finished) choose(queuedTools.shift()!);
    if (w.finished) queuedTools.length = 0;
  };
  for (let i = 0; i < 2; i++) {
    tools[i].position.copy(fromHook(i));
    stands[i].position.copy(fromHook(i));
    w.bind({
      id: i ? 'shower' : 'sponge',
      label: i ? '花洒，冲洗车身' : '海绵，擦出泡沫',
      // The dock stays reachable while the tool crosses the body. The moving
      // tool itself remains draggable, and taking it over cancels queued taps.
      object: stands[i],
      hit: (p) => w.cast(p).intersectObject(tools[i], true).length > 0,
      radius: 32,
      priority: 4,
      down: () => {
        if (toolTarget < 0) take(i);
      },
      move: (e) => {
        if (held !== i) {
          if (!e.drag) return;
          take(i);
        }
        scrubAt(e.p);
      },
      up: () => {
        if (held === i) release();
      },
      tap: () => {
        if (held !== -1 || w.finished || clean() === 12 || queuedTools.length >= (w.challenge ? 11 : 7)) return;
        queuedTools.push(i);
        continueWashing();
      },
    });
  }
  const rotate = () => {
    release();
    selected = -1;
    heading = rotation - PI * 0.29;
    w.cb.ring('tap');
  };
  w.bind({
    id: 'turn',
    label: '旋转洗车台',
    object: dial,
    radius: 24,
    priority: 6,
    tap: rotate,
    down: () => {
      dragYaw = rotation;
      selected = -1;
    },
    move: (e) => {
      heading = rotation = dragYaw + (e.p.x - e.first.x) * 0.011;
      w.moved();
    },
    key: (key) => {
      heading = key === 'Home' ? 0 : rotation + (key === 'ArrowLeft' ? -0.455 : 0.455);
    },
  });
  const touchBody = (e: Gesture) => {
    if (selected >= 0 && !w.finished) {
      take(selected);
      scrubAt(e.p);
    } else {
      dragYaw = rotation;
      dragging = true;
    }
  };
  const moveBody = (e: Gesture) => {
    if (dragging) {
      rotation = heading = dragYaw + (e.p.x - e.first.x) * 0.011;
      w.moved();
    } else scrubAt(e.p);
  };
  const nextTool = (i: number) => w.challenge ? washTask(stages).tool : stages[i] === 2 ? 1 : 0;
  const releaseBody = (e: Gesture, cancel: boolean) => {
    const finger = selected;
    release();
    if (cancel || e.drag) return;
    if (w.finished) return;
    const choice = nearest(e.p);
    if (finger < 0 && choice.n >= 0 && choice.d < Math.min(w.width, w.height) * 0.185) {
      direct(choice.n, nextTool(choice.n));
      return;
    }
    if (choice.n >= 0 && choice.d < 0.16 * w.width) direct(choice.n, finger);
  };
  w.bind({
    id: 'body',
    label: '拿着工具擦车，空手可转动车身',
    object: car.group,
    local: [0, 1, 0],
    down: touchBody,
    move: moveBody,
    up: releaseBody,
    key: (key) => {
      if (held !== -1) release();
      heading = rotation + (key === 'ArrowRight' ? -0.36 : 0.36);
    },
  });
  mud.marks.forEach((m, i) => {
    w.bind({
      id: 'mud' + i,
      label: '车身上的第' + (i + 1) + '处泥迹',
      object: m.origin,
      enabled: () => stages[i] !== 3,
      hit: () => false,
      radius: 0,
      tap: () => direct(i, selected >= 0 ? selected : nextTool(i)),
    });
  });
  w.floorTap = () => {
    release();
    selected = -1;
  };
  w.hint = () => {
    if (w.finished || clean() === 12) return;
    if (w.challenge) return washTask(stages).tool === 1 ? 'shower' : 'sponge';
    if (soap() + clean() === 12) return 'shower';
    return selected === 0 ? 'mud' + stages.findIndex(n => n < 2) : 'sponge';
  };
  w.captureState = () => ({rotation: Math.atan2(sin(rotation), cos(rotation)), dirt: [...stages], rinsed: clean() === 12});
  w.cameraPose = (): Pose => {
    // Keep the tool docks still from the first interactive frame.
    return w.portrait
      ? [clamp(10.915 / w.aspect, 17.49, 28.41), 0.181, 0.487, 0, 1.668, 0.191]
      : w.fit([12.731, 0.412, 0.255, -0.061, 2.064, 0], 1.502);
  };
  w.onResize = () => {
    if (toolTarget < 0) release();
    tools.forEach((tool, i) => {
      stands[i].position.copy(fromHook(i));
      if (!moving || i !== last) tool.position.copy(fromHook(i));
    });
  };
  refresh();
  if (w.finished) {w.data.dry = true; w.cb.coach('washFinish');}
  else if (w.challenge) w.cb.coach('wash');
  else if (soap()) w.cb.coach('soap');
  else if (wet()) w.cb.coach('waterOnly');
  else if (clean()) w.cb.coach('washBack');
  w.update((t, dt) => {
    if (wiping >= 0) {
      const progress = clamp((t - wiping) / (w.quiet ? 0.85 : 1.35), 0, 1);
      cloth.visible = progress < 1;
      cloth.position.set((progress - .5) * 3.6, car.roof / car.group.scale.x + .08, .52 * sin(4 * PI * progress));
      cloth.rotation.y = .23 * cos(4 * PI * progress);
      for (const bead of beads) bead.visible = progress < 1 && bead.position.x > cloth.position.x;
      w.invalidate();
      if (progress === 1) {
        wiping = -1;
        ending = t;
        w.data.dry = true;
        w.cb.washPhase('done');
        w.done('小车冲干净，也擦干了');
      }
    }
    const prior = rotation;
    rotation = clearMotion(rotation, heading, dt * (toolTarget >= 0 ? 5.94 : 2.784));
    if (abs(prior - rotation) > 0.00001) {
      w.moved();
      car.group.rotation.y = rotation;
    }
    bay.table.rotation.y = rotation;
    car.group.rotation.y = rotation;
    mud.sync();
    bay.roof.scale.set(w.portrait ? 0.818 : 1, 1, w.portrait ? 0.701 : 1);
    bay.roof.position.z = w.portrait ? -1.976 : 0;
    bay.flow(t, stages, last === 1 && liveContact);
    if (!w.quiet)
      for (let i = 0; i < 2; i++) {
        bay.brushes[i].rotation.y += dt * (i ? 1 : -1) * (liveContact ? 5.02 : 0.724);
        const progress = clamp((t - ending) / 1.39, 0, 1);
        bay.brushes[i].position.z = -2.257 + 2.021 * sin(PI * progress);
      }
    dial.position.copy(floorSpin());
    dial.rotation.y = w.portrait ? 0.23 : 0.145;
    dial.rotation.x = -0.624;
    dial.scale.setScalar(w.portrait ? 1.04 : 1);
    if (until > 0 && t > until) {
      toolTarget = -1;
      until = -1;
      liveContact = false;
      touched = false;
      moving = false;
      continueWashing();
    }
    tools.forEach((tool, i) => {
      const home = fromHook(i);
      const active = moving && i === last,
        doing = active && touched;
      const pos = active ? spotPoint.clone() : home.clone();
      if (active) {
        if (i) pos.add(vec(1.264, 0.876, 1.094));
        else if (doing) pos.addScaledVector(w.camera.position.clone().sub(pos).normalize(), 0.169);
        else pos.add(vec(0, 0, 0.211));
      } else if (i === selected) pos.y += 0.136;
      const a = active && held === i ? 1 : 1 - Math.exp(-dt * (active ? 25 : 16));
      if (tool.position.distanceToSquared(pos) > 0.000004) {
        tool.position.lerp(pos, a);
        w.invalidate(true);
      }
      tool.rotation.set(
        i ? -0.019 : -0.166,
        i ? 0.088 : 0.312,
        i ? (active ? -0.323 : 0.03) : active ? -0.168 : 0.116,
      );
      if (i) {
        if (doing) {
          const nozzleLocal = tool.worldToLocal(spotPoint.clone()).sub(head.head.position).normalize();
          head.head.quaternion.setFromUnitVectors(vec(0, 0, 1), nozzleLocal);
        } else head.head.rotation.set(0, -0.716, 0);
      }
      const pressure = i ? 1 : doing ? 0.623 : 1;
      const size = (i === selected ? 1.046 : 1) * (w.portrait ? 1.214 : 1);
      tool.scale.set(size, size, size * damp(tool.scale.z / size, pressure, 24, dt));
      stands[i].position.copy(home);
      stands[i].rotation.y = i ? -0.088 : 0.255;
      stands[i].scale.set(1, w.portrait ? 0.672 : 1, 1);
    });
    if (moving || held >= 0) w.invalidate();
    const a = stands[1].localToWorld(vec(0.153, -0.866, -0.041)),
      b = hose.localToWorld(vec(0.157, -0.809, 0));
    const reach = clamp(a.distanceTo(b) * 0.195, 0.341, 1.55);
    bay.hose.recurve([
      a,
      a.clone().add(vec(0.459, -0.247, 0.117)),
      a
        .clone()
        .lerp(b, 0.531)
        .setY(0.391)
        .add(vec(0.276, 0, reach)),
      b
        .clone()
        .add(vec(0.157, -0.331, 0.148))
        .setY(max(0.373, b.y - 0.432)),
      b,
    ]);
    water.visible = last === 1 && moving && liveContact;
    if (water.visible) {
      const p = head.nozzle.getWorldPosition(vec());
      direction.subVectors(spotPoint, p).normalize();
      const q = new T.Quaternion().setFromUnitVectors(up, direction);
      for (let j = 0; j < water.count; j++) {
        const phase = (t * 3.028 + j * 0.657) % 1,
          spread = 0.052 + 0.179 * phase;
        drops.position.lerpVectors(p, spotPoint, phase);
        drops.position.y += spread * cos(j * 0.438) + 0.158 * sin(phase * PI);
        drops.position.x += spread * 0.53 * sin(j * 3.144);
        drops.position.z += spread * sin(j * 2.173) * 0.874;
        drops.quaternion.copy(q);
        drops.scale.set(0.016, 0.065 + (j % 4) * 0.012, 0.016);
        drops.updateMatrix();
        water.setMatrixAt(j, drops.matrix);
      }
      water.instanceMatrix.needsUpdate = true;
    }
    for (const b of balls)
      if (b.life > 0) {
        b.life -= dt;
        b.v.y -= dt * (b.m.material === foamMaterial ? 1 : 6.537);
        b.m.position.addScaledVector(b.v, dt);
        b.m.scale.setScalar(b.r * min(1, b.life * 5.23));
        if (b.life < 0.0001 || b.m.position.y < 0.34) b.m.visible = false;
        w.invalidate();
      }
    spark.visible = t - ending < 2.1;
    if (spark.visible) {
      spark.scale.setScalar(0.78 + 0.29 * sin(t - ending));
      glint.opacity = min(0.86, 2.1 - (t - ending));
    }
    Object.assign(w.data, {rotation: Math.round(rotation * 100) / 100, tool: selected});
  });
}
