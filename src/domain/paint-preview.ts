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
// Keep just the current large print in memory. A full-resolution picture
// for every colour would crowd out game progress in localStorage.
let poster: {id: string; tag: string; image: string} | undefined;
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
export function paintedPoster(id: string) {
  if (poster?.id === id && poster.tag === signature(id)) return poster.image;
}

export function updatePreview(id: string, tag: string, source?: string | HTMLCanvasElement) {
  if (signature(id) !== tag) return;
  // Only a freshly rendered plate may become a large print. External strings
  // and previously stored badges still go through the strict thumbnail check.
  const plate = typeof source === 'string' ? undefined : source;
  const full = plate?.toDataURL('image/webp', 0.91);
  const image = plate ? (safe(full) ? full : compactPreview(plate)) : source;
  if (tag && !safe(image)) return;
  if (tag && full) poster = {id, tag, image: full};
  else if (poster?.id === id) poster = undefined;
  saveValue(bucket(id), tag ? {tag, image, model: revision(id)} : null);
  subscriptions.forEach((update) => update());
}

// iOS may encode canvas output as PNG even when WebP was requested. Preserve
// the transparent background and keep every optional thumbnail small.
function compactPreview(plate: HTMLCanvasElement) {
  const small = document.createElement('canvas');
  const ctx = small.getContext('2d');
  if (!ctx) return;
  for (const width of [268, 196, 164, 128, 98]) {
    small.width = width;
    small.height = Math.round(width * 0.6);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(plate, 0, 0, small.width, small.height);
    const image = small.toDataURL('image/webp', 0.81);
    if (safe(image)) return image;
  }
}
