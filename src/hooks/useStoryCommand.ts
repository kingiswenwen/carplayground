import {useEffect, useRef, useState} from 'react';
import {nextStoryCommand} from '../game/v2/workshop-planner';
import type {Command, Scenario, Snapshot} from '../game/v2/rules';

export function useStoryCommand(enabled: boolean, scenario: Scenario, snapshot: Snapshot, driver?: string) {
  const worker = useRef<Worker | null>(null);
  const sequence = useRef(0);
  const [answer, setAnswer] = useState<{snapshot: Snapshot; command: Command | null}>();

  useEffect(() => {
    if (!enabled) return;
    try {
      const guide = new Worker(new URL('../game/v2/story-guide.worker.ts', import.meta.url), {type: 'module'});
      worker.current = guide;
      return () => {guide.terminate(); worker.current = null;};
    } catch {
      // A browser without workers still has the same story controls.
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const request = ++sequence.current;
    const guide = worker.current;
    const fallback = () => setAnswer({snapshot, command: nextStoryCommand(scenario, snapshot, driver)});
    if (!guide) {
      const timer = setTimeout(fallback, 0);
      return () => clearTimeout(timer);
    }
    const receive = ({data}: MessageEvent<{request: number; command: Command | null}>) => {
      if (data.request === request) setAnswer({snapshot, command: data.command});
    };
    guide.addEventListener('message', receive);
    guide.addEventListener('error', fallback, {once: true});
    guide.postMessage({request, scenario, snapshot, driver});
    return () => {
      guide.removeEventListener('message', receive);
      guide.removeEventListener('error', fallback);
    };
  }, [enabled, scenario, snapshot, driver]);

  return {command: enabled ? answer?.command : undefined, planning: enabled && answer?.snapshot !== snapshot};
}
