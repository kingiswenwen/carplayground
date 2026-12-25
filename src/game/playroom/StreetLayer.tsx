import {useLayoutEffect, useRef, useState} from 'react';
import type {StreetRenderer} from '../../three/StreetRenderer';
import type {MatState} from './drive-mat';

type Stage = 'loading' | 'ready' | 'paper' | 'failed';

export function useStreetLayer(carId: string, mat: MatState) {
  const host = useRef<HTMLDivElement>(null);
  const street = useRef<StreetRenderer | null>(null);
  const [stage, setStage] = useState<Stage>('loading');
  const [attempt, retry] = useState(0);
  const [paper, showPaper] = useState(false);
  const current = useRef(mat);
  useLayoutEffect(() => {
    current.current = mat;
    street.current?.setMat(mat);
  }, [mat]);
  useLayoutEffect(() => {
    if (paper) {
      setStage('paper');
      return;
    }
    const box = host.current!;
    let closed = false;
    setStage('loading');
    const canvas = document.createElement('canvas');
    box.append(canvas);
    function release() {
      clearTimeout(limit);
      closed = true;
      street.current?.dispose();
      street.current = null;
      canvas.remove();
    }
    function fail() {
      if (closed) return;
      release();
      setStage('failed');
    }
    const limit = setTimeout(fail, 20000);
    import('../../three/StreetRenderer')
      .then(async ({StreetRenderer}) => {
        if (closed) return;
        const renderer = new StreetRenderer(canvas, fail);
        street.current = renderer;
        renderer.setMat(current.current);
        await renderer.load(carId);
        if (closed) return;
        clearTimeout(limit);
        setStage('ready');
      })
      .catch(fail);
    return () => {
      if (!closed) release();
    };
  }, [carId, paper, attempt]);
  return {
    host,
    stage,
    toggle: () => {
      if (stage === 'failed') retry((n) => n + 1);
      else showPaper(!paper);
    },
  };
}
