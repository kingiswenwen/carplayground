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
  waiting?.controller.abort();
  const item = waiting = request(id);
  void item.bytes.catch(() => {}); // load() will surface a failed request.
  return () => {
    if (waiting === item) {
      item.controller.abort();
      waiting = undefined;
    }
  };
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
