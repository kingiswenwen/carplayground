import {useEffect, useRef, useState} from 'react';
import {BookOpen, Box} from 'lucide-react';

export function BookModel({activity, step}: {activity: string; step: number}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const fail = () => {
      if (!controller.signal.aborted) {
        setError(true);
        setOpen(false);
      }
    };
    const root = host.current!;
    const check = new MutationObserver(() => {
      if (root.dataset.error) fail();
    });
    check.observe(root, {attributes: true, attributeFilter: ['data-error']});
    void import('../game/valley/pop-up')
      .then(({unfold}) => unfold(root, activity, step, controller.signal))
      .catch(fail);
    return () => {
      check.disconnect();
      controller.abort();
    };
  }, [activity, step, open]);
  return (
    <>
      {open && <div className="fold-stage" ref={host} />}
      {error && (
        <span role="status" className="pop-error">
          立体玩具没能打开，点积木重试。
        </span>
      )}
      <button
        type="button"
        className="wheel-key pop-key"
        aria-label={open ? '翻回绘本插画' : '打开会动的立体玩具'}
        aria-pressed={open}
        onClick={() => {
          setError(false);
          setOpen(!open);
        }}
      >
        {open ? <BookOpen /> : <Box />}
      </button>
    </>
  );
}
