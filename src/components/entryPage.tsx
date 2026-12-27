import {useEffect, useState, type ComponentType, type ReactNode} from 'react';

// The launch screen is already visible. Resolve the entry route directly so
// React need not hold a second Suspense fallback before starting the 3D scene.
export function entryPage<P extends object>(load: () => Promise<ComponentType<P>>) {
  return function Entry({pending, ...props}: P & {pending?: ReactNode}) {
    const [Page, setPage] = useState<ComponentType<P>>();
    const [failed, setFailed] = useState(false);
    useEffect(() => {
      let active = true;
      void load().then(
        page => { if (active) setPage(() => page); },
        () => { if (active) setFailed(true); },
      );
      return () => { active = false; };
    }, []);
    if (failed) throw new Error('Entry module unavailable');
    return Page ? <Page {...(props as P)} /> : pending ?? (
      <div className="town-loading" data-route-pending="" role="status" aria-label="正在准备">
        <span className="entry-mark" />
      </div>
    );
  };
}
