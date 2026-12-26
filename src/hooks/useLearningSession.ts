import {useEffect, useRef, useState} from 'react';
import {content, type ActivityDefinition} from '../domain/content';
import {newSessionId} from '../domain/session-id';
import {audio} from '../services/audio';
import {db, finishSession, safely, type SessionRecord, type SessionResult, type Settings} from '../services/storage';

import {hasPendingResults, queueSessionResult, retryPendingResults} from '../services/pending-session-results';

export function useLearningSession(activity: ActivityDefinition, settings: Settings, carId: string, restoredCompletion: boolean, visit?:Pick<SessionRecord,"toy"|"book">) {
  const [initial] = useState<SessionRecord>(() => ({...visit,id: newSessionId(), activityId: activity.id, activityVersion: activity.version,
    contentReleaseId: content.id, carIds: [carId], difficulty: settings.difficulty, locale: 'zh-CN', audioEnabled: settings.sound,
    startedAt: new Date().toISOString(), state: 'playing', hints: 0, durationMs: 0}));
  const id = initial.id;
  const [paused, setPaused] = useState(document.hidden);
  const [recordStatus, setRecordStatus] = useState<'idle'|'saving'|'saved'|'error'>('idle');
  const ended = useRef(false), alive = useRef(true), isPaused = useRef(document.hidden);
  const elapsed = useRef(0), last = useRef(performance.now()), start = useRef<Promise<boolean>>(Promise.resolve(false));
  const saving = useRef(false);

  useEffect(() => {
    let cancelled = false, started = false;
    alive.current = true;
    queueMicrotask(() => {
      if (cancelled) return;
      if (!restoredCompletion) {
        started = true;
        start.current = safely(async () => {await db.sessions.put(initial); return true;}, false, `session:${id}`);
      }
      if (hasPendingResults()) void retrySave();
    });
    const hide = () => {
      if (document.hidden && !isPaused.current) {
        elapsed.current += performance.now() - last.current;
        isPaused.current = true; setPaused(true); audio.stop();
      }
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      cancelled = true; alive.current = false;
      document.removeEventListener('visibilitychange', hide); audio.stop();
      const duration = elapsed.current + (isPaused.current ? 0 : performance.now() - last.current);
      // A queued completion owns its terminal state. Leaving must not turn a
      // failed completion into a misleading exit record.
      if (started && !ended.current) void start.current.then(() => safely(() => finishSession(id, 'exited', 0, duration), false, `session:${id}`));
    };
    // Entry metadata belongs to this immutable attempt, including StrictMode setup.
  }, [id]);

  const retrySave = async () => {
    if (!alive.current || isPaused.current || !hasPendingResults() || saving.current) return;
    saving.current = true;
    setRecordStatus('saving');
    const saved = await retryPendingResults();
    saving.current = false;
    if (alive.current) setRecordStatus(saved ? (ended.current ? 'saved' : 'idle') : 'error');
  };
  const finish = (summary: string) => {
    if (!alive.current || ended.current || isPaused.current) return;
    ended.current = true;
    const result: SessionResult = {...initial, state: activity.mode === 'open' ? 'participated' : 'completed',
      durationMs: elapsed.current + performance.now() - last.current, summary, endedAt: new Date().toISOString()};
    queueSessionResult(result, start.current);
    void retrySave();
  };
  const resume = () => {last.current = performance.now(); isPaused.current = false; setPaused(false);};
  const observe = async (text: string): Promise<boolean> => {
    if (!alive.current || isPaused.current) return false;
    if (!text.trim()) return true;
    return safely(async () => {
      await db.observations.put({id, activityId: activity.id, text: text.trim().slice(0, 500), createdAt: new Date().toISOString()});
      return true;
    }, false, `observation:${id}`);
  };
  return {paused, finish, resume, observe, recordStatus, retrySave};
}
