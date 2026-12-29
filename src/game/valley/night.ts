import {clue, friendNames, friendCues} from '../../domain/experiments';
import * as T from 'three';
import {World, type Pose, type Gesture, type Screen} from './world';
import {group, PI, cos, sin, vec, abs, damp, max, min, clamp, hypot, TAU, ivory} from './kit';
import {moonlight} from './outing';
import {friend, badge} from './friends';
import {Garden, landscape, treeLine, fence} from './meadow';
import {player} from './motor';
import {cottage} from './buildings';
export async function night(w: World) {
  const {scene, k} = w,
    {box, finish, cyl, ring} = k;
  const lane = (x: number, z: number) => min(abs(z - 3.25) - 1.675, 5 * abs(x + 0.72) - 4 - z);
  landscape(k, scene, lane);
  const wood = group(scene),
    trees = new Garden(k, scene);
  const hue = finish(0x20375d, 0.33, 0.32),
    gold = finish(0xd29634, 0.29, 0.556),
    light = finish(0xfff2bb, 0.341, 0.147);
  light.emissive.set(0xffc864);
  light.emissiveIntensity = 1.782;
  moonlight(w);
  const lodge = cottage(k, scene, -6.175, -7.112);
  lodge.rotation.y = 0.347;
  for (const s of [-1, 1]) {
    fence(k, wood, [s * 0.35, 0.01, -4.176], [s * 8.51, 0.01, -4.176]);
    trees.oak(7.621 * s, 0, -1.715, 6.851);
    for (let i = 0; i < 15; i++)
      trees.pine(
        s * (2.967 + k.random() * 10.52),
        0,
        -7.26 - k.random() * 7,
        3.164 + 3.586 * k.random(),
        i > 3,
      );
  }
  trees.sow(
    lane,
    () => 0,
    (x, z) => !(abs(x) < 6.41 && z > -4.064 && z < 0.1),
    11,
    8,
  );
  treeLine(trees);
  const fog = k.keep(
    new T.ShaderMaterial({
      uniforms: {shine: {value: new T.Color(0xffea8c)}},
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 point;void main(){point=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 point;uniform vec3 shine;void main(){float f=point.y;float a=.087*f+.018;gl_FragColor=vec4(shine,a*smoothstep(0.,.31,f));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`,
    }),
  );
  const fireflyGroup = group(scene);
  for (let i = 0; i < 62; i++) {
    const x = (k.random() - 0.5) * 17.836,
      y = 0.352 + k.random() * 2.825,
      z = -0.758 - k.random() * 8.459;
    k.ball(fireflyGroup, x, y, z, 0.024, 0.026, 0.025, light, false);
    if (i % 3 === 0) k.halo(fireflyGroup, x, y, z, 0.343, 0xffdc52, 0.459);
  }
  k.bake(fireflyGroup);
  k.bake(wood);
  const data = w.state;
  const seen = new Set<number>(
    Array.isArray(data.seen) ? data.seen.filter((i) => Number.isInteger(i) && i >= 0 && i < 3) : [],
  );
  const order = friendNames.map((_, i) => (i + w.round) % 3);
  const showFriends = () => {
    w.clues(...order.map((kind, i) => clue(friendNames[kind], seen.has(i))));
    if (w.challenge && seen.size < 3)
      w.cb.mission(seen.size ? `再照亮${3 - seen.size}位，记住第一位` : '照亮三位朋友，记住第一位');
  };
  // The saved discovery order also identifies the first hiding place.
  if (seen.size === 3 && !w.story && !w.challenge) seen.clear();
  showFriends();
  if (seen.size) w.cb.coach(seen.size === 3 ? 'foundAll' : seen.size === 2 ? 'foundTwo' : 'foundOne');
  const friends = order.map((kind, i) => {
    const type = friendNames[kind];
    const a = friend(k, scene, type),
      x = (i - 1) * 4.107,
      z = i === 1 ? -2.937 : -0.647;
    a.root.position.set(x, 0.064, z);
    a.root.rotation.y = (1 - i) * 0.422;
    trees.bush(x - 1.02, 0.056, z - 0.426, 0.695);
    trees.bush(x + 0.951, 0.056, z - 0.892, 0.665);
    k.ao(scene, x, 0.091, z, 1.94, 1.41);
    const star = badge(k, scene, x, 2.332, z, 'star', ivory, 0.532);
    star.traverse((o) => {
      if (o instanceof T.Mesh) o.material = light;
    });
    const halo = k.halo(scene, x, 1.773, z, 0.718, 0xffdd3b, 0.788);
    const lamp = new T.PointLight(0xffd781, 0, 3, 1.612);
    lamp.position.set(x + 0.04, 2.013, z + 0.681);
    scene.add(lamp);
    const blind = group(scene, x, 0.05, z);
    for (let j = -1; j < 2; j++) {
      k.ball(blind, j * 0.45, 0.52, 0, 0.59, j === 0 ? 0.86 : 0.61, 0.58, 0x4d8551);
      k.ball(blind, j * 0.47, 0.8, 0.48, 0.085, 0.085, 0.085, gold);
    }
    k.bake(blind);
    blind.visible = false;
    return {a, x, z, star, halo, lamp, blind};
  });
  trees.finish();
  const truck = await player(w, 0.814);
  truck.place(-1.133, 3.791, 0.832, 0.01);
  truck.light(true);
  const stand = group(scene, -0.367, 1.083, 3.02);
  cyl(stand, 0, -0.446, 0, 0.304, 1.216, hue);
  box(stand, 0, 0.132, 0, 0.864, 0.116, 0.706, gold);
  const fixture = group(stand, 0, 0.552, 0);
  cyl(fixture, 0, 0, 0, 0.429, 1.163, hue, PI / 2, 0, 0, 0.476);
  ring(fixture, 0, 0, 0.539, 0.448, 0.068, gold);
  cyl(fixture, 0, 0, 0.557, 0.413, 0.095, light, PI / 2);
  cyl(fixture, 0, 0, -0.591, 0.461, 0.161, gold, PI / 2);
  for (let i = 0; i < 3; i++) ring(fixture, 0, 0, -0.307 + i * 0.116, 0.456, 0.032, gold);
  fixture.traverse((m) => (m.castShadow = false));
  const source = fixture.getWorldPosition(vec());
  const spot = new T.SpotLight(0xffdea2, 102, 17, 0.336, 0.319, 1.696);
  spot.position.copy(source);
  spot.castShadow = !w.r.weak;
  spot.shadow.bias = -0.00046;
  spot.shadow.normalBias = 0.031;
  spot.shadow.mapSize.set(768, 768);
  spot.shadow.camera.near = 0.519;
  spot.shadow.camera.far = 17;
  scene.add(spot, spot.target);
  w.hooks.push(() => spot.shadow.dispose());
  const beam = new T.Mesh(new T.ConeGeometry(1, 1, 42, 1, true), fog);
  beam.frustumCulled = false;
  scene.add(beam);
  const up = vec(0, -1, 0),
    dir = vec();
  const focus = vec(w.read('fx', 1.526, -6.17, 6.17), 0.723, w.read('fz', 0.762, -4.3, 1.91));
  const target = focus.clone();
  let remembering = false,
    needsHint = false;
  const uncover = (i: number) => {
    if (!remembering) return;
    const first = seen.values().next().value;
    if (first === i) {
      remembering = false;
      w.cb.coach('rightFriend');
      showFriends();
      if (w.challenge) {
        w.cb.mission('找到第一位朋友啦');
        w.done('记住了第一位朋友藏在哪里');
      } else w.cb.ring('snap');
    } else {
      const peek = friends[i];
      peek.blind.visible = false;
      peek.a.root.visible = true;
      w.cb.coach('wrongFriend');
      if (w.challenge) {
        needsHint = true;
        w.cb.mission('换个树丛，再找找第一位');
      }
      w.later(1.4, () => {
        if (remembering) {
          peek.a.root.visible = false;
          peek.blind.visible = true;
          w.invalidate(true);
        }
      });
    }
    w.moved();
  };
  const recall = () => {
    const first = seen.values().next().value;
    if (remembering || first === undefined || seen.size < 3 || (w.challenge && w.finished)) return;
    remembering = true;
    for (const item of friends) {
      item.a.root.visible = false;
      item.blind.visible = true;
    }
    w.clues(clue(friendNames[order[first]]));
    w.cb.coach('tryRecall');
    if (w.challenge) w.cb.mission('点树丛，找出最先照亮的朋友');
    w.moved();
  };
  w.experiment = recall;
  if (w.challenge && seen.size === 3) recall();
  let next = -1,
    active = false;
  const pointAt = (v: T.Vector3) => {
    target.set(clamp(v.x, -6.17, 6.17), 0.711, clamp(v.z, -4.3, 1.91));
    active = true;
    w.moved();
  };
  const aim = (p: Screen) => {
    let cand = -1,
      loss = max(35, min(w.width * 0.135, 83));
    for (const [i, {a}] of friends.entries()) {
      const v = w.screen(a.root, [0, 1.12, 0]),
        delta = hypot(v.x - p.x, v.y - p.y);
      if (delta < loss) {
        loss = delta;
        cand = i;
      }
    }
    if (cand < 0) pointAt(w.ground(p, 0.827));
    else {
      if (!remembering && seen.has(cand) && seen.size < 3) w.cb.coach('stillHidden');
      pointAt(friends[cand].a.root.position);
    }
  };
  const move = (e: Gesture) => aim(e.p);
  const toggle = () => {
    next = (next + 1) % 3;
    pointAt(friends[next].a.root.position);
    w.cb.ring('tap');
  };
  w.bind({
    id: 'lamp',
    label: '转动探照灯找朋友',
    object: fixture,
    priority: 3,
    radius: 41,
    move,
    tap: toggle,
    key: (key) => pointAt(friends[key === 'ArrowLeft' ? 0 : key === 'ArrowRight' ? 2 : 1].a.root.position),
  });
  w.bind({
    id: 'nightCar',
    label: '用小车灯找朋友',
    object: truck.group,
    local: [0, 0.941, 0],
    radius: 31,
    move,
    tap: toggle,
  });
  friends.forEach(({a}, i) =>
    w.bind({
      id: 'friend' + i,
      label: '照亮' + ['小兔', '小熊', '鸭宝宝'][order[i]],
      object: a.root,
      local: [0, 1.1, 0],
      radius: 35,
      tap: () => {
        if (!remembering && seen.has(i) && seen.size < 3) w.cb.coach('stillHidden');
        pointAt(a.root.position);
      },
      move,
    }),
  );
  friends.forEach(({blind, a}, i) =>
    w.bind({
      id: 'bush' + i,
      object: blind,
      local: [0, 0.75, 0],
      label: '找一找第' + (i + 1) + '个树丛',
      radius: 40,
      priority: 3,
      tap: () => {
        pointAt(a.root.position);
        uncover(i);
      },
    }),
  );
  w.floorTap = aim;
  w.emptyDown = {object: scene, id: 'woods', label: '照亮树林', down: move, move, up: (e) => aim(e.p)};
  w.hint = () => {
    if (seen.size < 3) return 'lamp';
    if (remembering && needsHint) return 'bush' + seen.values().next().value;
  };
  w.captureState = () => ({fx: focus.x, fz: focus.z, seen: [...seen]});
  w.cameraPose = (): Pose =>
    w.portrait
      ? [max(18.84, 17.316 / w.aspect), -0.12, 0.693, 0, 0.981, 1.014]
      : w.fit([16.743, 0.093, 0.409, 0, 1.317, 0.636], 1.471);
  w.update((t, dt) => {
    const d = focus.distanceTo(target);
    if (d > 0.003) {
      focus.lerp(target, 1 - Math.exp(-dt * (w.grab ? 37 : 9)));
      w.invalidate(true);
    }
    const length = focus.distanceTo(source);
    spot.target.position.copy(focus);
    fixture.lookAt(focus);
    dir.subVectors(focus, source).normalize();
    const distance = length + 1.36,
      radius = distance * Math.tan(spot.angle * 0.856);
    beam.position.copy(source).addScaledVector(dir, distance * 0.5);
    beam.quaternion.setFromUnitVectors(up, dir);
    beam.scale.set(radius, distance, radius);
    if (!w.quiet) fireflyGroup.position.y = 0.13 * sin(t * 0.814);
    friends.forEach(({a, x, z, star, halo, lamp}, i) => {
      const line = vec(x, 0.721, z).sub(source).normalize();
      const cross = dir.angleTo(line);
      if (
        active &&
        cross < spot.angle * 0.712 &&
        Math.hypot(x - focus.x, z - focus.z) < 1.163 &&
        !seen.has(i)
      ) {
        w.remember(friendCues[order[i]]);
        seen.add(i);
        showFriends();
        w.cb.ring('tap');
        w.cb.coach(seen.size === 1 ? 'foundOne' : seen.size === 2 ? 'foundTwo' : 'foundAll');
        w.say(`找到了 ${seen.size} 位，还藏着 ${3 - seen.size} 位`);
        w.moved();
        if (seen.size === 3) {
          if (w.challenge) {
            // Let the last star light up before the bushes hide everyone.
            w.cb.mission('找齐了，记住他们的位置');
            w.later(1.4, recall);
          } else w.done('三位朋友都找到了');
        }
      }
      if (!remembering) {
        a.root.visible = true;
        friends[i].blind.visible = false;
      }
      const found = seen.has(i) && !remembering;
      star.visible = found;
      star.position.y = 2.364 + 0.087 * sin(t * 2.45 + (i * TAU) / 3);
      halo.visible = !found;
      halo.scale.setScalar(w.quiet ? 0.59 : 0.36 + 0.524 * (1 + cos(2.9 * t + 2 * i)));
      lamp.intensity = damp(lamp.intensity, found ? 3.6 : 0, 11, dt);
      a.animate(t, found, false, w.quiet);
    });
    Object.assign(w.data, {
      friends: order,
      remembering,
      seen: [...seen],
      x: +focus.x.toFixed(2),
      z: +focus.z.toFixed(2),
    });
  });
}
