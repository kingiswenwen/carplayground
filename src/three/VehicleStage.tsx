import {useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref} from 'react';
import {MotorPrint} from '../components/MotorPrint';
import {LoaderCircle as CircleDashed} from 'lucide-react';
import {studioModel} from './motor-show';
import {VehicleRenderer} from './VehicleRenderer';
import type {ShowroomPaint} from '../domain/showroom-paint';
import type {VehicleViewActions} from '../domain/vehicle-view';

type StageProps = {
  carId: string;
  paint: ShowroomPaint | null;
  actionsRef: Ref<VehicleViewActions>;
  onUnavailable: (recoverable: boolean) => void;
  onReady: () => void;
  onZoom: (percent: number) => void;
  recovery: boolean;
};

export function VehicleStage({carId, paint, actionsRef, onUnavailable, onReady, onZoom, recovery}: StageProps) {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<VehicleRenderer|null>(null);
  const [readyCar, setReadyCar] = useState('');
  const [failure, setFailure] = useState<{id: string; recoverable: boolean} | null>(null);
  const ready = readyCar===carId;
  const callbacks = useRef({carId,onUnavailable,onReady,onZoom});
  callbacks.current={carId,onUnavailable,onReady,onZoom};
  useImperativeHandle(actionsRef,()=>({
    adjustZoom:percent=>stage.current?.adjustZoom(percent),resetView:()=>stage.current?.resetView(),
    photoMode:on=>stage.current?.photoMode(on), capture:()=>stage.current?.capture(),
  }),[]);

  // OrbitControls needs the canvas to stay attached until its listeners are removed.
  useLayoutEffect(() => {
    try {
      stage.current = new VehicleRenderer(
        host.current!,
        (loadedId) => {
          setReadyCar(loadedId);
          if (loadedId === callbacks.current.carId) callbacks.current.onReady();
        },
        (recoverable) => setFailure({id: callbacks.current.carId, recoverable}),
        (percent) => callbacks.current.onZoom(percent),
        recovery,
      );
    } catch {
      setFailure({id: callbacks.current.carId, recoverable: true});
    }
    return () => {
      stage.current?.dispose();
      stage.current = null;
    };
  }, [recovery]);
  useLayoutEffect(() => {
    setReadyCar('');
    if (!studioModel(carId)) setFailure({id: carId, recoverable: false});
    else void stage.current?.load(carId);
  }, [carId, recovery]);
  useLayoutEffect(() => {
    if(ready)stage.current?.setPaint(paint);
  }, [paint,ready]);
  // The parent first resets its selection, then processes a synchronous WebGL failure.
  useEffect(() => {
    if (failure && failure.id === callbacks.current.carId) callbacks.current.onUnavailable(failure.recoverable);
  }, [failure]);

  return <div className="vehicle-stage" data-ready={ready}>
    <div className="vehicle-model-surface" ref={host}/>
    {!ready&&<MotorPrint id={carId} key={carId} poster/>}
    {!ready&&<span className="stage-loading" aria-hidden="true"><CircleDashed/></span>}
  </div>;
}
