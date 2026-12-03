import { Howl, Howler } from 'howler';
import { assetUrl } from '../domain/content';

const packagedClips = import.meta.glob<string>(
  ['../assets/story-books/*.mp3', '../assets/voices/*.mp3'],
  {eager: true, query: '?url', import: 'default'},
);
function resolveVoice(id: string) {
  return packagedClips[`../assets/voices/${id}.mp3`] ??
    packagedClips[`../assets/story-books/${id}.mp3`] ??
    (/^vehicle-name-CAR\d+$/.test(id) ? assetUrl(id) : undefined);
}

let enabled = false;
let current: Howl | undefined;
let settleCurrent: ((success: boolean) => void) | undefined;
let generation = 0;
let error = '';
const listeners = new Set<() => void>();
function report(message: string) { error = message; listeners.forEach(fn => fn()); }
type ClipFeedback = { onPlay: () => void; onError: () => void };
async function playSequence(ids:string[],requested=false,feedback?:ClipFeedback) {
  audio.stop();
  if ((!enabled&&!requested)||document.hidden) return;
  const token=generation;
  if(requested)Howler.volume(1);
  for(const id of ids){
    if(token!==generation||(!enabled&&!requested))return;
    const success=await new Promise<boolean>(resolve=>{
      const settle=(success:boolean)=>{if(settleCurrent===settle)settleCurrent=undefined;resolve(success);};
      settleCurrent=settle;
      const fail=(message:string)=>{
        if(token===generation){if(feedback)feedback.onError();else report(message);}
        settle(false);
      };
      const url = resolveVoice(id);
      if (!url) {fail('这段声音暂时没找到。'); return;}
      const clip=new Howl({src:[url],volume:.85,preload:true,
        onplay:()=>{if(token===generation)feedback?.onPlay();},
        onend:()=>settle(true),onstop:()=>settle(false),
        onloaderror:()=>fail('声音还没到，点“重听”再试一次。'),
        onplayerror:()=>fail('声音暂时没播放，点“重听”再试一次。'),
      });
      current=clip;
      void Howler.ctx?.resume().catch(()=>fail('声音暂时没播放，点“重听”再试一次。'));
      clip.play();
    });
    if(token!==generation)return;
    const clip=current;current=undefined;clip?.unload();
    if(!success)break;
  }
}
export const audio = {
  subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
  getError: () => error,
  setEnabled(value: boolean, unlock = false) {
    enabled = value;
    if (!value) { this.stop(); return; }
    if (!unlock) return;
    // Initialize/resume in the original click handler, before hash navigation
    // or async loading can leave Safari's user-gesture task.
    Howler.volume(1);
    const token = generation;
    void Howler.ctx?.resume().catch(() => { if (enabled && token === generation) report('点“重听”再开启声音。'); });
  },
  stop() {
    generation++;
    // Howler queues stop during loading; unloading need not emit onstop.
    // Settle our queue explicitly before destroying the pending clip.
    settleCurrent?.(false);
    settleCurrent = undefined;
    const clip = current;
    current = undefined;
    clip?.stop(); clip?.unload(); report('');
  },
  prepareRequested(){const token=generation;Howler.volume(1);void Howler.ctx?.resume().catch(()=>{if(token===generation)report('声音暂时没播放，点“重听”再试一次。');});},
  play(...ids:string[]){return playSequence(ids);},
  playRequested(...ids:string[]){return playSequence(ids,true);},
  playRequestedClip(id:string,feedback:ClipFeedback){return playSequence([id],true,feedback);},
};
