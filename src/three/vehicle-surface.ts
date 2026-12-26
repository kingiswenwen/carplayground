// Shared by the web renderer and the offline SceneKit exporter. Never infer
// a paintable part from its name. Shared atlases keep their authored values.
export function vehicleSurface(
  name: string,
  body: boolean,
  masked: boolean,
  roughness: number,
  metalness: number,
  hasMap: boolean,
) {
  const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
  const authored = {roughness, metalness};
  if (masked || hasMap) return authored;
  if (body) return {roughness: clamp(roughness, 0.2, 0.35), metalness: clamp(metalness, 0.12, 0.48)};
  if (/tyre|tire|pneu/i.test(name) && !/rim|metal|brake/i.test(name))
    return {roughness: clamp(roughness, 0.75, 0.95), metalness: 0};
  if (isWindow(name)) return {roughness: clamp(roughness, 0.09, 0.33), metalness: clamp(metalness, 0, 0.24)};
  if (/chrome|alumin|steel/i.test(name))
    return {roughness: clamp(roughness, 0.2, 0.45), metalness: clamp(metalness, 0.8, 1)};
  if (/plastic/i.test(name)) return {roughness: clamp(roughness, 0.45, 0.75), metalness: 0};
  return authored;
}

export function isWindow(name: string) {
  return /window|windscreen|windshield|glass/i.test(name) && !/light|lamp|mirror/i.test(name);
}
