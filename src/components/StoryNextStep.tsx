import {ArrowRight, Pause, RotateCcw, Volume2} from './TownIcons';
import {PlaySymbol} from './PlaySymbol';
import {useEffect, useState} from 'react';
import type {StepChoice, StoryStep} from '../game/v2/story-step';

type Props = {
  step?: StoryStep;
  progressing: boolean;
  planning: boolean;
  listening: boolean;
  onListen: () => void;
  onAction: (action: StepChoice) => void;
  onPreview: (action: StepChoice) => void;
  onUndo?: () => void;
  undoWet?: boolean;
  continueHref?: string;
  onContinue?: () => void;
  onStop: () => void;
  stalled?: boolean;
};

function StepPicture({choice}: {choice: StepChoice}) {
  if (choice.shape === 'length') return <span className="story-step-plank" aria-hidden="true">
    {Array.from({length: choice.value ?? 0}, (_, i) => <i key={i}/>)}
  </span>;
  return <span className="story-step-picture" data-shape={choice.shape} data-size={choice.value}>
    <PlaySymbol name={choice.symbol}/>
  </span>;
}

export function StoryNextStep({step, progressing, planning, listening, onListen, onAction, onPreview, onUndo, undoWet, continueHref, onContinue, onStop, stalled}: Props) {
  const clueKey = step?.choices.map(choice => `${choice.label}:${choice.emphasized ?? ''}`).join('|');
  const [shownClue, setShownClue] = useState<string>();
  useEffect(() => {
    if (!clueKey || !step || step.choices.length < 2 || planning || progressing) return;
    const timer = setTimeout(() => setShownClue(clueKey), 4200);
    return () => clearTimeout(timer);
  }, [clueKey, planning, progressing]);
  const title = continueHref ? '这一段完成啦' : onUndo ? undoWet ? '画纸沾到雨了' : '退一步再试试'
    : step?.title ?? '看看小车';
  return <section className="story-step" aria-label="下一步" data-story-step={continueHref ? 'continue' : onUndo ? 'undo' : step?.line}
    data-show-clue={!!stalled || (!!clueKey && shownClue === clueKey)}>
    <div className="story-step-copy">
      <span aria-live="polite">{title}</span>
      <button type="button" className="picture-button" aria-label={listening ? '停止下一步提示' : '听下一步'}
        aria-pressed={listening} onClick={() => {setShownClue(clueKey); onListen();}}>{listening ? <Pause/> : <Volume2/>}</button>
    </div>
    <div className="story-step-actions" data-options={step?.choices.length}>
      {progressing ? <button type="button" className="button" onClick={onStop}><Pause/>停止试跑</button>
        : continueHref ? <a className="button primary" href={continueHref} onClick={onContinue}>继续故事<ArrowRight/></a>
        : onUndo ? <button type="button" className="button primary" onClick={onUndo}>
            <RotateCcw/>{undoWet ? '回到淋雨前' : '撤回一步再试'}
          </button>
        : step?.choices.map((choice, index) => <button key={index} type="button" className="button story-step-action"
            data-story-action={choice.command.kind} data-emphasized={choice.emphasized} disabled={planning}
            onFocus={() => onPreview(choice)} onPointerEnter={() => onPreview(choice)}
            onClick={() => onAction(choice)}><StepPicture choice={choice}/><span>{choice.label}</span></button>)}
      {!progressing && !continueHref && !onUndo && !step && <span className="story-step-wait" aria-hidden="true"><PlaySymbol name="car"/></span>}
    </div>
  </section>;
}
