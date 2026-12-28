import {assetUrl} from '../domain/content';
import {vehicleModel, type VehicleModelSpec} from '../domain/vehicle-models';
import {loadModelBytes} from './model-bytes';

// Only the selected car is retained. Route, poster and WebGL stage can all
// ask for it while mounting, including React's development remount.
type Download = {
  id: string;
  users: number;
  controller: AbortController;
  bytes: Promise<ArrayBuffer>;
  expiry?: ReturnType<typeof setTimeout>;
};
let current: Download | undefined;

function releaseSoon(item: Download, ms: number) {
  if (current !== item || item.users) return;
  clearTimeout(item.expiry);
  item.expiry = setTimeout(() => {
    if (current !== item) return;
    current = undefined;
    item.controller.abort();
  }, ms);
}

function acquire(spec: VehicleModelSpec) {
  clearTimeout(current?.expiry);
  if (current?.id === spec.id) return current;
  current?.controller.abort();
  const controller = new AbortController();
  const bytes = loadModelBytes(assetUrl('model-' + spec.id), spec, controller.signal);
  const item: Download = {id: spec.id, controller, bytes, users: 0};
  current = item;
  void bytes.catch(() => {
    if (current === item) current = undefined;
  });
  return item;
}

export function warmModel(id: string) {
  const spec = vehicleModel(id);
  if (!spec) return;
  const item = acquire(spec);
  // Bound even abandoned speculative work (for example, a failed route import).
  releaseSoon(item, 30000);
  return () => releaseSoon(item, 750);
}

export function previewModel(id: string) {
  const connection = (navigator as Navigator & {connection?: {saveData?:boolean; effectiveType?:string}}).connection;
  if (document.hidden || connection?.saveData || /2g/.test(connection?.effectiveType ?? '')) return;
  return warmModel(id);
}

export async function showroomBytes(id: string, signal: AbortSignal) {
  signal.throwIfAborted();
  const item = acquire(vehicleModel(id)!);
  item.users++;
  const cancel = () => {
    item.users--;
    releaseSoon(item, 750);
  };
  signal.addEventListener('abort', cancel, {once:true});
  try {
    const bytes = await item.bytes;
    signal.throwIfAborted();
    return bytes;
  } finally {
    signal.removeEventListener('abort', cancel);
    if (!signal.aborted) cancel();
  }
}
