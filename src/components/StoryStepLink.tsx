import {useLayoutEffect, useRef, useState} from 'react';
import {ArrowDown} from 'lucide-react';

// A short screen may show only the artwork. Point to the real controls without
// skipping a choice, advancing the story or stealing focus while it loads.
export function StoryStepLink({target, label}: {target: string; label: string}) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [below, setBelow] = useState(false);
  useLayoutEffect(() => {
    const node = anchor.current?.parentElement?.querySelector<HTMLElement>(target);
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      setBelow(entry.intersectionRatio < 0.8 && entry.boundingClientRect.bottom > window.innerHeight);
    }, {threshold: [0, 0.8, 1]});
    observer.observe(node);
    return () => observer.disconnect();
  }, [target]);
  return (
    <span ref={anchor} className="story-step-link">
      {below && (
        <button type="button" onClick={() => {
          const node = anchor.current?.parentElement?.querySelector<HTMLElement>(target);
          node?.scrollIntoView({block:'center', behavior:'instant'});
        }}>{label} <ArrowDown size={18} /></button>
      )}
    </span>
  );
}
