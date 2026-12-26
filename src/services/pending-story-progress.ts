import {resetStoryMoments} from './story-moments';
import {newSessionId} from '../domain/session-id';
import {getStoryBook, getStoryChoice} from '../domain/story-books';
import type {StoryProgress} from './storage';

const prefix = 'carplayground-story-pending:';
const playedPrefix = 'carplayground-story-played:';
const toyDraftPrefix = 'carplayground-story-toy-v1:';
const revisionKey = 'carplayground-story-reset';
const drafts = new Map<string, {progress: StoryProgress; revision: string}>();
const played = new Map<string, string>();

function revision() {
  try {return localStorage.getItem(revisionKey) ?? '';}
  catch {return '';}
}

export const storyToyDraftKey = (storyId: string, choiceId: string, carId: string) =>
  `${toyDraftPrefix}${revision()}:${storyId}:${choiceId}:${carId}`;

export function rememberStoryPlay(storyId: string, choiceId: string, complete: boolean) {
  const key = `${playedPrefix}${storyId}:${choiceId}`;
  const value = `${revision()}:${complete}`;
  played.set(key, value);
  try {sessionStorage.setItem(key, value);}
  catch { /* The active tab can still finish the story without storage. */ }
}

export function storyPlayCompletion(storyId: string, choiceId: string) {
  const key = `${playedPrefix}${storyId}:${choiceId}`;
  const stamp = revision();
  let value = played.get(key);
  try {value ??= sessionStorage.getItem(key) ?? undefined;}
  catch {}
  if (value === `${stamp}:true`) return true;
  if (value === `${stamp}:false`) return false;
}

export function pendingStoryProgress(storyId: string, version: number, frames: number) {
  try {
    const value = sessionStorage.getItem(prefix + storyId);
    if (value && !drafts.has(storyId)) drafts.set(storyId, JSON.parse(value));
  } catch {}
  const draft = drafts.get(storyId);
  const progress = draft?.progress;
  if (draft?.revision !== revision() || progress?.storyId !== storyId || progress.version !== version
      || !Number.isInteger(progress.frame) || progress.frame < 0 || progress.frame >= frames
      || typeof progress.finished !== 'boolean' || !Number.isFinite(Date.parse(progress.updatedAt))) return;
  const story = getStoryBook(storyId);
  if (progress.choice !== undefined && (!story || !getStoryChoice(story, progress.choice))) return;
  if (progress.completedChoice !== undefined && progress.completedChoice !== progress.choice) return;
  return progress;
}

// A browser refresh can recover a turn before its IndexedDB transaction finishes.
export function bufferStoryProgress(progress: StoryProgress) {
  const draft = {progress, revision: revision()};
  drafts.set(progress.storyId, draft);
  try {
    sessionStorage.setItem(prefix + progress.storyId, JSON.stringify(draft));
    return true;
  } catch {return false;}
}

export function releaseStoryProgress(progress: StoryProgress) {
  if (drafts.get(progress.storyId)?.progress !== progress) return;
  drafts.delete(progress.storyId);
  try {sessionStorage.removeItem(prefix + progress.storyId);}
  catch {}
}

// A successful parent replacement invalidates cached turns in other open tabs too.
export function clearPendingStoryProgress() {
  resetStoryMoments();
  drafts.clear();
  played.clear();
  try {
    localStorage.setItem(revisionKey, newSessionId());
    for (let index = localStorage.length - 1; index >= 0; index--) {
      const key = localStorage.key(index);
      if (key?.startsWith(toyDraftPrefix)) localStorage.removeItem(key);
    }
  }
  catch {}
  try {
    for (let index = sessionStorage.length - 1; index >= 0; index--) {
      const key = sessionStorage.key(index);
      if (key?.startsWith(prefix) || key?.startsWith(playedPrefix)) sessionStorage.removeItem(key);
    }
  } catch {}
}
