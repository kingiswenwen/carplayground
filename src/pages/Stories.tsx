import '../styles/family.css';
import {BookModel} from '../components/BookModel';
import {Token} from '../game/valley/Insignia';
import {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {ArrowLeft, ArrowRight, Volume2, Pause, RotateCcw, Check,Play} from 'lucide-react';
import {StoryArtwork} from '../components/StoryScene';
import '../styles/logbook.css';
import {readTrip,href} from '../game/valley/trip';
import {activeCar} from '../domain/active-car';
import {getStoryBook, getStoryChoice, type StoryChoice} from '../domain/story-books';
import {storyChoiceLine, storyLine, storyPlayLine} from '../domain/voice-lines';
import {audio} from '../services/audio';
import {db, safely, type StoryProgress} from '../services/storage';
import {bufferStoryProgress, pendingStoryProgress, releaseStoryProgress, storyPlayCompletion} from '../services/pending-story-progress';

const version = 1;

export function Story({storyId, initialFrame, initialBranch, playedBranch, soundEnabled, backToStudio = false}: {
  storyId: string; initialFrame?: number; initialBranch?: string; playedBranch?: string; soundEnabled: boolean; backToStudio?: boolean;
}) {
  const story = getStoryBook(storyId)!;
  const [draft] = useState(() => pendingStoryProgress(storyId, version, story.frames.length));
  const arrivalChoice = initialFrame === 2 ? getStoryChoice(story, initialBranch)?.id : undefined;
  const returnedChoice = initialFrame === 3 && playedBranch && storyPlayCompletion(storyId, playedBranch)
    ? getStoryChoice(story, playedBranch)?.id : undefined;
  const [frame, setFrame] = useState(initialFrame ?? draft?.frame ?? 0);
  const [choice, setChoice] = useState(returnedChoice ?? arrivalChoice ?? draft?.choice);
  const [completedChoice, setCompletedChoice] = useState(() => returnedChoice ??
    (draft?.completedChoice && storyPlayCompletion(storyId, draft.completedChoice) !== false ? draft.completedChoice : undefined));
  const [loaded, setLoaded] = useState(!!returnedChoice || (!!draft && initialFrame === undefined));
  const [finished, setFinished] = useState(draft?.finished ?? false);
  const [saveState, setSaveState] = useState<'saving' | 'saved' | 'failed'>('saving');
  const [readFailed, setReadFailed] = useState(false);
  const [readAttempt, setReadAttempt] = useState(0);
  const storageReady = useRef(false);
  const epoch = useRef(0);
  const saveAttempt = useRef(0);
  const requestedNarration=useRef(false);
  const [narration,setNarration]=useState(0);

  const [listening,setListening]=useState<string>();
  const voiceId=useRef(0);
  const turnDirection=useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const focusNextFrame = useRef(false);
  const selected = getStoryChoice(story, choice);
  const sceneChoice = frame === 2 ? selected : undefined;
  const endChoice = frame === 3 && selected?.id === completedChoice ? selected : undefined;
  const current = sceneChoice?.result ?? story.frames[frame];
  const currentText = endChoice?.ending ?? current.text;
  const clip = endChoice ? storyPlayLine(story, endChoice, 'ending') : storyLine(story, sceneChoice?.id ?? frame);
  const latestCompletedChoice = (nextChoice?: string, remembered?: string) => {
    const candidate = getStoryChoice(story, nextChoice) ?? story.choices.find(option => option.activity === story.activity);
    if (!candidate) return;
    const complete = storyPlayCompletion(storyId, candidate.id) ?? (remembered === candidate.id);
    return complete ? candidate.id : undefined;
  };
  const stopNarration=useCallback(()=>{
    voiceId.current++;
    audio.stop();
    setListening(undefined);
  },[]);
  const playNarration=useCallback(async(clip:string,requested:boolean)=>{
    const id=++voiceId.current;
    setListening(clip);
    try{await (requested ? audio.playRequested(clip) : audio.play(clip));}
    finally{if(id===voiceId.current)setListening(undefined);}
  },[]);

  const consumeReturnStep = () => {
    if (initialFrame !== undefined && location.hash.startsWith(`#/stories/${storyId}?`)) {
      const origin = backToStudio ? '?origin=studio' : '';
      history.replaceState(history.state, '', `${location.pathname}${location.search}#/stories/${storyId}${origin}`);
    }
  };

  const makeProgress = (nextFrame: number, nextFinished: boolean, nextChoice: string | undefined, completed: string | undefined): StoryProgress => ({
    storyId, version, frame: nextFrame, finished: nextFinished, updatedAt: new Date().toISOString(),
    ...(nextChoice && {choice: nextChoice}),
    ...(completed && completed === nextChoice && {completedChoice: completed}),
  });

  const persist = async (progress: StoryProgress) => {
    const attempt = ++saveAttempt.current;
    const currentEpoch = epoch.current;
    if (bufferStoryProgress(progress)) consumeReturnStep();
    setSaveState('saving');
    if (!storageReady.current) return;
    const saved = await safely(async () => {await db.storyProgress.put(progress);return true;}, false, `story:${storyId}`);
    if (saved) releaseStoryProgress(progress);
    if (currentEpoch !== epoch.current || attempt !== saveAttempt.current) return;
    if (saved) consumeReturnStep();
    setSaveState(saved ? 'saved' : 'failed');
  };

  useEffect(() => {
    const currentEpoch = ++epoch.current;
    void (async () => {
      const result = await safely(async () => ({saved: await db.storyProgress.get(storyId)}), null, `story:read:${storyId}`);
      if (currentEpoch !== epoch.current) return;
      if (!result) {
        setReadFailed(true);
        setLoaded(true);
        return;
      }
      storageReady.current = true;
      const {saved} = result;
      const latestDraft = pendingStoryProgress(storyId, version, story.frames.length);
      const pending = latestDraft && (!saved || latestDraft.updatedAt >= saved.updatedAt) ? latestDraft : undefined;
      const previous = pending ?? saved;
      const requestedFrame = saveAttempt.current === 0 ? initialFrame : undefined;
      const rememberedFrame = previous?.frame;
      const nextFrame = requestedFrame ?? (rememberedFrame !== undefined && story.frames[rememberedFrame] ? rememberedFrame : 0);
      const nextFinished = !!(previous?.finished || saved?.finished);
      const requestedChoice = requestedFrame === 3 ? returnedChoice : requestedFrame === 2 ? arrivalChoice : undefined;
      const preferredChoice = requestedChoice ?? getStoryChoice(story, previous?.choice)?.id;
      const nextCompleted = latestCompletedChoice(preferredChoice, previous?.completedChoice);
      const nextChoice = preferredChoice ?? nextCompleted;
      setReadFailed(false);
      setFrame(nextFrame);
      setChoice(nextChoice);
      setCompletedChoice(nextCompleted);
      setFinished(nextFinished);
      setLoaded(true);
      if (requestedFrame !== undefined || !previous || nextCompleted !== previous.completedChoice || (pending && pending.finished !== nextFinished)) {
        void persist(makeProgress(nextFrame, nextFinished, nextChoice, nextCompleted));
      }
      else if (pending) void persist(pending);
      else {
        if (latestDraft) releaseStoryProgress(latestDraft);
        setSaveState('saved');
      }
    })();
    return () => {epoch.current++;};
  }, [storyId, initialFrame, arrivalChoice, returnedChoice, readAttempt]);

  const changeFrame = (nextFrame: number, nextFinished = finished, listen = false, nextChoice = choice) => {
    stopNarration();
    if (listen) audio.prepareRequested();
    requestedNarration.current = listen;
    turnDirection.current = Math.sign(nextFrame - frame);
    focusNextFrame.current = nextFrame !== frame;
    const completed = latestCompletedChoice(nextChoice, completedChoice);
    const confirmedChoice = nextChoice ?? completed;
    setFrame(nextFrame);
    setChoice(confirmedChoice);
    setCompletedChoice(completed);
    setFinished(nextFinished);
    if (listen) setNarration(value => value + 1);
    void persist(makeProgress(nextFrame, nextFinished, confirmedChoice, completed));
  };

  useLayoutEffect(() => {
    if (focusNextFrame.current) {
      focusNextFrame.current = false;
      heading.current?.focus({preventScroll: true});
    }
  }, [frame]);
  useEffect(()=>{
    if(!loaded)return;
    const requested=requestedNarration.current;
    requestedNarration.current=false;
    if(requested || soundEnabled)void playNarration(clip,requested);
  },[loaded,clip,narration,soundEnabled,playNarration]);
  useEffect(()=>()=>{voiceId.current++;audio.stop();},[]);
  if (!loaded) return <div className="pictorial-loading story-loading" data-route-pending role="status"><Token kind="book"/><span>故事正在打开…</span></div>;
  const classic=new URLSearchParams(location.search).get('classic')==='1';
  const model=classic?activeCar():readTrip().model;
  const shelf=classic?'#/explore/studio':href('atlas',model)+'&area=shelf';
  const playHref = (branch?: StoryChoice) => `#/play/${branch?.activity ?? story.activity}?story=${storyId}&step=2&car=${model}${backToStudio ? '&origin=studio' : ''}${branch ? `&choice=${branch.id}` : ''}`;
  const listen = (id: string) => listening === id ? stopNarration() : void playNarration(id, true);
  return <div className="picture-story storybook-reader" data-frame={frame} data-story={storyId} data-save={saveState} data-choice={choice}>
   <div className="storybook-top">
    <a className="picture-button wheel-key" data-town-back href={backToStudio?shelf:'#/explore'} aria-label={backToStudio?'回到故事画室':'回到探索'}><ArrowLeft/></a>
    <h1 className="port-title">{story.title}</h1>
    <div className="storybook-listening">
     {clip && <button type="button" className="picture-button wheel-key" aria-label={listening===clip?'停止朗读':'听这一幕'} aria-pressed={listening===clip} onClick={()=>listen(clip)}>{listening===clip?<Pause/>:<Volume2/>}</button>}
     {clip && <button type="button" className="picture-button wheel-key" aria-label="从头听" onClick={()=>changeFrame(0,finished,true)}><RotateCcw/></button>}
    </div>
   </div>
   <article className="storybook-spread">
    <div className="story-picture storybook-picture" key={frame} data-turn={turnDirection.current}>
     <StoryArtwork key={current.art} name={current.art} priority/>
     <BookModel activity={sceneChoice?.activity??story.activity} step={frame}/>
    </div>
    <div className="storybook-page">
     <h2 ref={heading} tabIndex={-1}>{current.title}</h2>
     <p className="storybook-narrative">{currentText}</p>
     {frame===1 && <div className="storybook-choices" aria-label="选择接下来怎么做" role="group">
      {story.choices.map(option => {
        const optionClip=storyChoiceLine(story,option);
        return <div className="storybook-branch" key={option.id}>
          <a className="storybook-choice" href={playHref(option)} aria-current={selected?.id===option.id?'true':undefined}
            onClick={()=>void persist(makeProgress(2,finished,option.id,latestCompletedChoice(option.id,completedChoice)))}>
            <StoryArtwork name={option.result.art}/><span>{option.label}</span><Play fill="currentColor"/>
          </a>
          <button type="button" className="picture-button wheel-key" aria-pressed={listening===optionClip}
            aria-label={`${listening===optionClip?'停止听':'听选项'}：${option.label}`} onClick={()=>listen(optionClip)}>
            {listening===optionClip?<Pause/>:<Volume2/>}
          </button>
        </div>;
      })}
     </div>}
     {frame===2 && <a className="button primary story-activity-link" href={playHref(sceneChoice)}>一起玩 · {sceneChoice?.playLabel ?? story.playLabel}<Play fill="currentColor"/></a>}
     <div className="storybook-page-actions">
      {frame<3 ? <button className="button story-turn-button" type="button" onClick={()=>changeFrame(frame+1)}>
        {frame===1 ? '先往下看' : frame===2 ? '先看结尾' : '下一幕'}<ArrowRight/>
      </button> : <button className="button story-turn-button" type="button"
        aria-label={finished&&saveState==='saved'?'故事的小脚印已记下':'故事看完啦'} aria-disabled={finished} onClick={()=>{if(!finished)changeFrame(frame,true);}}>
        <Check/>{finished ? '已读完' : '故事看完啦'}
      </button>}
     </div>
    </div>
   </article>
   <div className="storybook-navigation">
    <button type="button" className="picture-button wheel-key" aria-label="上一幕" disabled={frame===0} onClick={()=>changeFrame(frame-1)}><ArrowLeft/></button>
    <div className="story-progress" aria-label="故事进度">{story.frames.map((item,i)=><button type="button" key={i} className="story-dot" aria-label={`第 ${i+1} 幕：${i===2 && selected ? selected.result.title : item.title}`} aria-current={frame===i?'step':undefined} onClick={()=>{if(i!==frame)changeFrame(i);}}>{i+1}</button>)}</div>
   </div>
   {readFailed?<div className="activity-feedback pictorial-error"><span role="status">故事进度暂时没读到，可以先看。</span><button className="button" onClick={()=>{setReadFailed(false);setReadAttempt(attempt=>attempt+1);}}>重新读取进度</button></div>:saveState==='failed'?<div className="activity-feedback pictorial-error"><span role="status">故事进度暂时没能保存。可以继续看，也可以重试。</span><button className="picture-button wheel-key" aria-label="重试保存进度" onClick={()=>void persist(makeProgress(frame,finished,choice,completedChoice))}><RotateCcw/></button></div>:<span className={finished&&frame===story.frames.length-1?'story-completion':'sr-only'} role="status">{saveState==='saving'?'正在记下这一幕…':finished?'这段故事已经记在这台设备。':''}</span>}
  </div>;
}
