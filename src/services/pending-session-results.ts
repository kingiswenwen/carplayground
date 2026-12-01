import {safely, saveSessionResult, type SessionResult} from './storage';
import {newSessionId} from '../domain/session-id';

const queueKey = 'carplayground-session-results';
const revisionKey = 'carplayground-session-reset';
const pending = new Map<string, {result: SessionResult; started: Promise<boolean>; revision: string}>();
let tail: Promise<unknown> = Promise.resolve();
let hydrated = false;

function revision() {
  try {return localStorage.getItem(revisionKey) ?? '';}
  catch {return '';}
}

function readPending() {
  if (hydrated) return;
  hydrated = true;
  try {
    const saved: {revision: string; results: SessionResult[]} = JSON.parse(sessionStorage.getItem(queueKey) ?? 'null');
    if (saved?.revision !== revision() || !Array.isArray(saved?.results)) return;
    for (const result of saved.results) {
      if (result && typeof result.id === 'string' && typeof result.activityId === 'string' &&
          (result.state === 'completed' || result.state === 'participated') && Number.isFinite(Date.parse(result.endedAt))) {
        pending.set(result.id, {result, started: Promise.resolve(false), revision: saved.revision});
      }
    }
  } catch { /* A blocked or outdated draft cannot prevent opening a board. */ }
}

function rememberPending() {
  const current = revision();
  const results = [...pending.values()].filter(item => item.revision === current).map(item => item.result);
  try {
    if (results.length) sessionStorage.setItem(queueKey, JSON.stringify({revision: current, results}));
    else sessionStorage.removeItem(queueKey);
  } catch { /* In memory, retry remains available when drafts cannot be written. */ }
}

export function hasPendingResults() {
  readPending();
  return pending.size > 0;
}
export function queueSessionResult(result: SessionResult, started: Promise<boolean>) {
  readPending();
  pending.set(result.id, {result, started, revision: revision()});
  rememberPending();
}
export function retryPendingResults(): Promise<boolean> {
  readPending();
  const run = async () => {
    for (const [id, item] of pending) {
      const started = await item.started;
      if (item.revision !== revision() || await safely(() => saveSessionResult(item.result, !started), false, `session:${id}`)) pending.delete(id);
    }
    rememberPending();
    return pending.size === 0;
  };
  const next = tail.then(run, run);
  tail = next;
  return next;
}

// Serialize explicit parent replacement/clear with in-flight retries. Failed
// operations leave the queue available; successful ones cannot resurrect it.
export function resetPendingResultsAfter<T>(work: () => Promise<T>): Promise<T> {
  const run = async () => {
    const value = await work();
    hydrated = true;
    pending.clear();
    try {localStorage.setItem(revisionKey, newSessionId());} catch {}
    rememberPending();
    return value;
  };
  const next = tail.then(run, run);
  tail = next.catch(() => undefined);
  return next;
}
