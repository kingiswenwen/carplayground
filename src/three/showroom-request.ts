import {assetUrl} from '../domain/content';
import {vehicleModel} from '../domain/vehicle-models';
import {loadModelBytes} from './model-bytes';

// Fetch the selected model while the renderer module loads. Ownership moves
// to the renderer on first use. Never warm the other 67 models or reuse errors.
function request(id: string) {
  const spec = vehicleModel(id)!;
  const controller = new AbortController();
  const bytes = loadModelBytes(assetUrl('model-' + id), spec, controller.signal);
  return {id, bytes, controller};
}
let waiting: ReturnType<typeof request> | undefined;

export function warmModel(id: string) {
  if (!vehicleModel(id)) return;
  if (waiting?.id !== id) {
    waiting?.controller.abort();
    const started = waiting = request(id);
    void started.bytes.catch(() => {
      if (waiting === started) waiting = undefined;
    });
  }
  const item = waiting;
  return () => {
    if (waiting === item) {
      item.controller.abort();
      waiting = undefined;
    }
  };
}

// At most one speculative download. A route change or actual selection can
// take over the same request. Idle preloads never create a WebGL context.
export function previewModel(id: string) {
  const connection = (navigator as Navigator & {connection?: {saveData?:boolean; effectiveType?:string}}).connection;
  if (document.hidden || connection?.saveData || /2g/.test(connection?.effectiveType ?? '')) return;
  return warmModel(id);
}

export async function showroomBytes(id: string, signal: AbortSignal) {
  signal.throwIfAborted();
  const item = waiting?.id === id ? waiting : request(id);
  if (waiting === item) waiting = undefined;
  const cancel = () => item.controller.abort();
  signal.addEventListener('abort', cancel, {once:true});
  try {return await item.bytes;}
  finally {signal.removeEventListener('abort', cancel);}
}
