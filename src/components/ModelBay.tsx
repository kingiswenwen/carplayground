import {useEffect, useRef} from 'react';
import {CarImage} from './CarImage';
import type {registerBay} from '../three/bay-motor';

export function ModelBay({id}: {id: string}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const link = useRef<ReturnType<typeof registerBay> | null>(null);
  const angle = useRef(0.596);
  const activate = useRef<() => void>(() => {});
  const gesture = useRef<{id: number; start: number; origin: number; moved: boolean} | null>(null);
  useEffect(() => {
    const surface = canvas.current!;
    let token = 0;
    let timer: ReturnType<typeof setTimeout>;
    const touch = window.matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1;
    const hide = () => {
      token++;
      clearTimeout(timer);
      activate.current = () => {};
      link.current?.close();
      link.current = null;
    };
    // Allow a flick past a shelf without starting eight separate downloads.
    const observer = new IntersectionObserver(([entry]) => {
      hide();
      if (!entry.isIntersecting) return;
      const version = token;
      let opening = false;
      const handle = async () => {
        if (opening || version !== token) return;
        opening = true;
        try {
          const {registerBay} = await import('../three/bay-motor');
          if (token === version) link.current = registerBay(surface, id, angle.current);
        } catch {
          /* The local preview is still selectable. */
        }
      };
      // A finger can brush several bays while scrolling. Allocate the extra
      // GPU surface only for the vehicle a touch user deliberately turns.
      activate.current = () => void handle();
      if (!touch) timer = setTimeout(activate.current, 283);
    });
    observer.observe(surface);
    const resize = new ResizeObserver(() => link.current?.turn(angle.current));
    resize.observe(surface);
    return () => {
      observer.disconnect();
      resize.disconnect();
      hide();
    };
  }, [id]);
  return (
    <div
      className="model-bay"
      onPointerDown={(e) => {
        if (e.button !== 0 || !e.isPrimary) return;
        gesture.current = {id: e.pointerId, start: e.clientX, origin: angle.current, moved: false};
      }}
      onPointerMove={(e) => {
        const g = gesture.current;
        if (!g || g.id !== e.pointerId) return;
        const dx = e.clientX - g.start;
        if (!g.moved && Math.abs(dx) > 9) {
          e.currentTarget.setPointerCapture(e.pointerId);
          g.moved = true;
          activate.current();
        }
        if (g.moved) {
          angle.current = g.origin - (dx * 5) / e.currentTarget.clientWidth;
          link.current?.turn(angle.current);
        }
      }}
      onPointerUp={(e) => {
        if (gesture.current?.id === e.pointerId && !gesture.current.moved) gesture.current = null;
      }}
      onLostPointerCapture={() => {
        if (gesture.current?.moved) gesture.current.id = -1;
      }}
      onPointerCancel={() => {
        gesture.current = null;
      }}
      onClick={(e) => {
        if (gesture.current?.moved && e.detail !== 0) {
          e.stopPropagation();
          e.preventDefault();
        }
        gesture.current = null;
      }}
      onDragStart={(e) => e.preventDefault()}
    >
      <CarImage carId={id} presentation="catalogue" recovery="symbol" lazy />
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}
