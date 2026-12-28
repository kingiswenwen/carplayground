import thumbs from '../visual/vehicle-thumbs';
import {useState, useSyncExternalStore} from 'react';
import {paintedPoster, paintedPreview, watchPreviews} from '../domain/paint-preview';
import {vehiclePreview} from '../domain/vehicle-preview';
import {assetUrl, getCar} from '../domain/content';
import pickup from '../game/valley/assets/pickup-front.webp';
import {symbolPreview} from '../visual/play-symbols';

export function useLivery(id: string, poster = false) {
  return useSyncExternalStore(watchPreviews, () => (poster ? paintedPoster(id) : undefined) ?? paintedPreview(id));
}
export function MotorPrint({
  id,
  poster = false,
  catalogue = false,
  priority = false,
}: {
  id: string;
  poster?: boolean;
  catalogue?: boolean;
  priority?: boolean;
}) {
  const livery = useLivery(id, poster);
  const [bad, failed] = useState<string[]>([]);
  const asset = vehiclePreview(id);
  const original = asset ? assetUrl(asset) : pickup;
  const uri = [livery, original].find((value) => value && !bad.includes(value)) ?? symbolPreview('wheel');
  const [loaded, setLoaded] = useState('');
  const thumbnail = uri === original && loaded !== uri && thumbs[id];
  return (
    <img
      key={id}
      alt={
        catalogue
          ? bad.includes(original)
            ? '暂时无法显示车辆图片'
            : (getCar(id)?.name ?? '小镇皮卡') + '，同车型独立立体模型渲染图'
          : ''
      }
      src={uri}
      style={thumbnail ? {background: 'center / contain no-repeat url(' + thumbnail + ')'} : undefined}
      onLoad={() => setLoaded(uri)}
      data-model={id}
      className={poster ? 'vehicle-poster' : undefined}
      draggable={false}
      fetchPriority={poster ? 'high' : 'auto'}
      loading={poster || priority ? 'eager' : 'lazy'}
      onError={() => {
        if (uri === livery || uri === original) failed((old) => [...old, uri]);
      }}
    />
  );
}
