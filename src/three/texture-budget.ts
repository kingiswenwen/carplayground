// Approximate RGBA8 with a complete mip chain. Leave room in the scene
// budget for the lightmap, environment, contact patches and shadow depth.
export function vehicleTextureScale(pixels: number, street: boolean) {
  const bytes = pixels * 4 * (4 / 3);
  const budget = (street ? 36 : 46) * 1024 * 1024;
  return bytes <= budget ? 1 : Math.sqrt(budget / bytes);
}
