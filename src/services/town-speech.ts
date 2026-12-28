// Short UI labels must survive the hash change they describe. The destination
// queues its recorded instructions behind this one utterance, never a backlog.
interface TownSpeaker {speak(text:string, id:number, volume:number):void; cancel():void}
let serial = 0;
let pending: {done:()=>void; stop:()=>void; promise:Promise<void>} | undefined;
export const labelFinished = () => pending?.promise;
export function cancelLabel() {
  const last = pending;
  if (!last) return;
  last.done();
  last.stop();
}
export function speakLabel(text: string, volume: number) {
  cancelLabel();
  const native = (window as Window & {TownSpeaker?: TownSpeaker}).TownSpeaker;
  const synth = window.speechSynthesis;
  if (!native && (!synth || !window.SpeechSynthesisUtterance)) return;
  const id = ++serial;
  let resolve!: () => void;
  const promise = new Promise<void>(finish => {resolve = finish;});
  const timer = window.setTimeout(() => {if (pending?.promise === promise) cancelLabel();}, 5500);
  const done = () => {
    if (pending?.promise !== promise) return;
    clearTimeout(timer);
    window.removeEventListener('town-spoken', complete);
    pending = undefined;
    resolve();
  };
  const complete = (e: Event) => {if ((e as CustomEvent).detail === id) done();};
  pending = {done, promise, stop: () => native ? native.cancel() : synth.cancel()};
  try {
    if (native) {
      window.addEventListener('town-spoken', complete);
      native.speak(text, id, volume);
    } else {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'zh-CN';
      const local = synth.getVoices().find(voice => voice.localService && /^zh[-_]CN$/i.test(voice.lang));
      if (local) utterance.voice = local;
      utterance.volume = volume;
      utterance.rate = 0.93;
      utterance.onend = utterance.onerror = done;
      synth.speak(utterance);
    }
  } catch {done();}
}
