import * as T from 'three';

// This is the reflection rig only. Long light sources draw a continuous line
// down the shoulder. Dark panels between them keep glass distinct from paint.
export function showroomEnvironment(renderer: T.WebGLRenderer, size: 64 | 128) {
  const studio = new T.Scene();
  const generator = new T.PMREMGenerator(renderer);
  const panel = new T.BoxGeometry();
  const materials: T.MeshBasicMaterial[] = [];
  const softbox = (
    x: number, y: number, z: number,
    w: number, h: number, d: number,
    r: number, g: number, b: number,
  ) => {
    const material = new T.MeshBasicMaterial({color: new T.Color(r, g, b)});
    const mesh = new T.Mesh(panel, material);
    materials.push(material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    studio.add(mesh);
    return mesh;
  };
  try {
    studio.background = new T.Color(0.102, 0.132, 0.17);
    softbox(0, -3, 0, 55, 0.1, 55, 0.27, 0.267, 0.249);
    softbox(0, 13, 0, 37, 0.1, 37, 0.89, 1.08, 1.31);
    softbox(0, 6, -12, 28, 8, 0.1, 0.52, 0.649, 0.82);
    softbox(0, 6, 13, 26, 7.5, 0.1, 0.38, 0.451, 0.531);
    softbox(-1, 3.85, 10, 22, 1.57, 0.1, 5.45, 5.86, 6.51);
    softbox(0, 6, -10, 21, 2.64, 0.1, 7.45, 8.1, 9);
    softbox(-8, 3.86, 0, 0.1, 1.07, 17, 6.33, 6.57, 7.05);
    softbox(9, 3, 0, 0.1, 2.63, 14, 3.87, 3.69, 3.4);
    softbox(-3, 9, 0, 2.81, 0.1, 16, 4.87, 4.93, 5.26);
    softbox(3.85, 8, -1, 1.314, 0.1, 11, 3.53, 3.49, 3.4);
    softbox(-6.8, 1.6, 5, 0.1, 6, 1.71, 2.87, 2.96, 3.04);
    return generator.fromScene(studio, 0.033, 0.1, 72, {size});
  } finally {
    generator.dispose();
    panel.dispose();
    for (const material of materials) material.dispose();
  }
}

// A low three-quarter view follows a sports car's waistline. Higher, shorter
// bodies show more of their side and roof, including a pickup's load bed.
export function deliveryAngle(size: T.Vector3) {
  const tall = T.MathUtils.smoothstep(size.y / size.x, 0.258, 0.467);
  return {yaw: 0.713 - tall * 0.132, pitch: 0.157 + tall * 0.091};
}

export function frameMiniature(camera: T.PerspectiveCamera, size: T.Vector3, aspect: number) {
  const {yaw, pitch} = deliveryAngle(size);
  const d = 11.86;
  const y = size.y * 0.438;
  const half = Math.max(2.712 / aspect, size.y * 0.523 + Math.sin(pitch) * 2.435 + 0.082);
  camera.zoom = 1;
  camera.aspect = aspect;
  camera.fov = T.MathUtils.radToDeg(2 * Math.atan(half / d));
  camera.position.set(0, y + d * Math.sin(pitch), d * Math.cos(pitch));
  camera.lookAt(0, y, 0);
  camera.updateProjectionMatrix();
  return yaw;
}
