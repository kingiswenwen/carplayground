import {useRef, type MouseEvent, type PointerEvent} from 'react';

// A busy WKWebView can deliver touch down/up without a compatibility click.
// Activate once on release inside the button. Keep native mouse, keyboard
// and assistive-technology clicks, including activations with detail === 0.
export function useTouchButton(activate: () => void) {
  const touch = useRef<{id: number; x: number; y: number} | null>(null);
  const consumed = useRef(false);
  return {
    onPointerDown(event: PointerEvent<HTMLButtonElement>) {
      if (!event.isPrimary) return;
      consumed.current = false;
      touch.current =
        event.button === 0 && event.pointerType === 'touch'
          ? {id: event.pointerId, x: event.clientX, y: event.clientY}
          : null;
    },
    onPointerCancel(event: PointerEvent<HTMLButtonElement>) {
      if (touch.current?.id !== event.pointerId) return;
      touch.current = null;
      consumed.current = true;
    },
    onPointerUp(event: PointerEvent<HTMLButtonElement>) {
      const start = touch.current;
      if (!start || start.id !== event.pointerId) return;
      touch.current = null;
      consumed.current = true;
      const {left, top, right, bottom} = event.currentTarget.getBoundingClientRect();
      const {clientX: x, clientY: y} = event;
      if (x < left || x > right || y < top || y > bottom || Math.hypot(x - start.x, y - start.y) > 16)
        return;
      activate();
    },
    onClick(event: MouseEvent<HTMLButtonElement>) {
      const handled = consumed.current;
      consumed.current = false;
      if (!handled || event.detail === 0) activate();
    },
  };
}
