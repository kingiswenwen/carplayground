import * as T from 'three';
import {vehicleTextureScale} from './texture-budget';

// Fit a cylinder enclosing the whole horizontal orbit. In camera space a
// point passes a side plane if depth + lateral/tan(half FOV) <= distance.
// Maximizing over the circle keeps the framing constant as the car turns.
export function studioFrame(radius: number, height: number, pitch: number, aspect: number) {
  const c = Math.cos(pitch),
    s = Math.sin(pitch),
    h = height / 2;
  // Use the long side of the frame as the lens reference. Balance the near
  // bottom against the far roof so the tires don't crowd the lower edge.
  const focal = Math.tan(T.MathUtils.degToRad(18)) / Math.max(1, aspect);
  const v = focal * 0.93;
  const top = radius * Math.abs(c - s / v) + h * (s + c / v);
  const bottom = radius * (c + s / v) + h * Math.abs(s - c / v);
  const shift = 0.57 * Math.min(0.75 * h, Math.max(0, ((bottom - top) * v) / (2 * c)));
  const distance = Math.max(
    radius * Math.hypot(c, 1 / (v * aspect)) + (h + shift) * s,
    bottom + shift * (s - c / v),
    top + shift * (s + c / v),
  );
  return {distance, center: h - shift, fov: T.MathUtils.radToDeg(2 * Math.atan(focal))};
}

// The controls operate on a unit orbit. Its inverse radius drives optical
// zoom for touch, buttons, trackpad and keyboard alike, even after a resize.
export function frameStudio(
  camera: T.PerspectiveCamera,
  orbit: T.PerspectiveCamera,
  bounds: T.Box3,
  aspect: number,
) {
  const size = bounds.getSize(new T.Vector3());
  const pitch = Math.atan2(orbit.position.y, Math.hypot(orbit.position.x, orbit.position.z));
  const {distance, center, fov} = studioFrame(Math.hypot(size.x, size.z) / 2, size.y, pitch, aspect);
  const target = bounds.getCenter(new T.Vector3());
  target.y = bounds.min.y + center;
  camera.fov = fov;
  camera.aspect = aspect;
  camera.zoom = 1 / orbit.position.length();
  camera.position.copy(orbit.position).setLength(distance).add(target);
  camera.lookAt(target);
  camera.far = Math.max(120, distance + 80);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return distance;
}

// The plinth edge is actual geometry so its profile is visible when orbiting
// near the floor. The cream insert and its bevel share a single material.
export function studioFloor() {
  const floor = new T.Group();
  const base = new T.Mesh(
    new T.PlaneGeometry(200, 200),
    new T.MeshStandardMaterial({color: 0x337989, roughness: 0.492}),
  );
  base.rotation.x = -Math.PI / 2;
  base.position.set(0,-0.17,94.25);
  base.receiveShadow=false;
  floor.add(base);
  const surface = new T.MeshStandardMaterial({color: 0xffe3ad, roughness: 0.538});
  surface.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 studioPoint;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nstudioPoint=position.xz;');
    shader.fragmentShader =
      'varying vec2 studioPoint;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      float dist=length(studioPoint);
      float aa=max(fwidth(dist),.001);
      float ring=1.-smoothstep(.006,.006+aa,abs(dist-2.905));
      float tick=abs(fract(atan(studioPoint.y,studioPoint.x)*11.45916+.5)-.5);
      float marks=smoothstep(2.93,2.94,dist)*(1.-smoothstep(2.97,2.98,dist))*(1.-smoothstep(.035,.08,tick));
      diffuseColor.rgb*=1.-.29*ring-.35*marks;
      diffuseColor.rgb*=1.-.11*smoothstep(.1,3.,dist);`,
      );
  };
  const profile = [
    [2.92, -0.17],
    [2.92, -0.135],
    [3, -0.135],
    [3.022, -0.124],
    [3.03, -0.103],
    [3.03, -0.057],
    [3.022, -0.03],
    [3, -0.013],
    [2.98, -0.009],
    [0, -0.009],
  ];
  const rim = new T.Mesh(
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      160,
    ),
    surface,
  );
  rim.receiveShadow = true;
  floor.add(rim);
  const shade = new T.Mesh(
    new T.RingGeometry(2.91, 3.48, 128, 12),
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const pts = shade.geometry.getAttribute('position');
  const colors = [];
  for (let i = 0; i < pts.count; i++) {
    const distance = Math.hypot(pts.getX(i), pts.getY(i));
    colors.push(0.06, 0.055, 0.035, 0.44 * Math.exp(-Math.max(0, distance - 3) * 10));
  }
  shade.geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 4));
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = -0.164;
  floor.add(shade);
  return floor;
}

// Resize only oversized sets before their first upload. A glTF image reused
// by different materials stays shared. An unavailable resize path keeps the
// original vehicle rather than interrupting the exhibit.
export async function budgetStudioTextures(root: T.Group, signal: AbortSignal, maxPixels=Infinity) {
  if (typeof createImageBitmap !== 'function' || typeof ImageBitmap === 'undefined') return;
  const images = new Map<ImageBitmap, Set<T.Texture['source']>>();
  root.traverseVisible((node) => {
    if (!(node instanceof T.Mesh)) return;
    for (const m of Array.isArray(node.material) ? node.material : [node.material]) {
      for (const texture of Object.values(m)) {
        if (!(texture instanceof T.Texture) || !(texture.image instanceof ImageBitmap)) continue;
        const img = texture.image;
        if (!images.has(img)) images.set(img, new Set());
        images.get(img)!.add(texture.source);
      }
    }
  });
  let pixels = 0;
  for (const img of images.keys()) pixels += img.width * img.height;
  const scale = Math.min(vehicleTextureScale(pixels, false),Math.sqrt(maxPixels/Math.max(1,pixels)));
  if (scale === 1) return;
  await Promise.all(
    [...images].map(async ([image, sources]) => {
      try {
        const resized = await createImageBitmap(image, {
          resizeWidth: Math.max(1, Math.floor(image.width * scale)),
          resizeHeight: Math.max(1, Math.floor(image.height * scale)),
          resizeQuality: 'high',
          colorSpaceConversion: 'none',
          premultiplyAlpha: 'none',
        });
        if (signal.aborted) {
          resized.close();
          return;
        }
        for (const source of sources) source.data = resized;
        image.close();
      } catch {
        /* Optional bitmap resize is unavailable on some browsers. */
      }
    }),
  );
}
