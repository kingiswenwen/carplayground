import {factoryPaint, loadValue, saveValue} from '../game/valley/trip';
import {vehicleModel} from './vehicle-models';
import {paintHex} from './showroom-paint';

// Cache only the changed livery. The paint recipe remains authoritative, so an
// old snapshot (even one from a previous app version) cannot change the car.
const bucket = (id: string) => 'badge/v1/' + id;
// Keep saved paint recipes when a mesh is replaced. A flat thumbnail from
// a previous mesh must never cover the newly delivered vehicle.
const revision = (id: string) => vehicleModel(id)?.sha256 ?? 'town-pickup';
const subscriptions = new Set<() => void>();
const maxSize = 16128;
export function watchPreviews(update: () => void) {
  subscriptions.add(update);
  return () => {
    subscriptions.delete(update);
  };
}
function signature(id: string) {
  const coat = factoryPaint(id);
  return coat ? paintHex(coat) + '/' + coat.finish : '';
}
function safe(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= maxSize &&
    /^data:image\/(?:webp;base64,UklGR|png;base64,iVBORw0KGgo)[A-Za-z0-9+/]+={0,2}$/.test(value)
  );
}
export function paintedPreview(id: string) {
  const tag = signature(id);
  if (!tag) return;
  const row = loadValue<{tag: string; image: string; model?: string} | null>(bucket(id), null);
  return row?.tag === tag && row.model === revision(id) && safe(row.image) ? row.image : undefined;
}
export function updatePreview(id: string, tag: string, image?: string) {
  if (signature(id) !== tag) return;
  if (tag && !safe(image)) return;
  saveValue(bucket(id), tag ? {tag, image, model: revision(id)} : null);
  subscriptions.forEach((update) => update());
}

// iOS may encode canvas output as PNG even when WebP was requested. Preserve
// the transparent background and keep every optional thumbnail small.
export function compactPreview(plate: HTMLCanvasElement) {
  const first = plate.toDataURL('image/webp', 0.86);
  if (safe(first)) return first;
  const small = document.createElement('canvas');
  const ctx = small.getContext('2d');
  if (!ctx) return;
  for (const width of [164, 128, 98]) {
    small.width = width;
    small.height = Math.round(width * 0.6);
    ctx.drawImage(plate, 0, 0, small.width, small.height);
    const image = small.toDataURL('image/webp', 0.81);
    if (safe(image)) return image;
  }
}
