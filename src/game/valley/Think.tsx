import {useEffect, useId, useLayoutEffect, useRef, useState} from 'react';
import {ArrowRight, Check, Lightbulb, Volume2, VolumeX, X} from 'lucide-react';
import {PlaySymbol} from '../../components/PlaySymbol';
import {audio} from '../../services/audio';
import {cancelLabel, labelFinished} from '../../services/town-speech';
import {tickets, type ToyId} from '../playroom/shelf';
import {choicesFor, puzzles} from './think-puzzles';
import './think.css';

type Props = {
  id: ToyId;
  sound?: boolean;
  onClose: () => void;
  onComplete: () => void;
};

function Pictures({items}: {items: string[]}) {
  return (
    <span className="think-pictures" aria-hidden="true">
      {items.map((item, i) => {
        const name = ['up', 'down', 'left'].includes(item) ? 'arrow' : item === 'garage-small' ? 'garage' : item;
        return <PlaySymbol key={i} name={name} data-picture={item} />;
      })}
    </span>
  );
}

export function Think(props: Props) {
  return <Question key={props.id} {...props} />;
}

function Question({id, sound = true, onClose, onComplete}: Props) {
  const puzzle = puzzles[id];
  const [choices] = useState(() => choicesFor(puzzle, Math.floor(Math.random() * (1 + puzzle.alternatives.length))));
  const [picked, pick] = useState<number>();
  const [notice, setNotice] = useState(false);
  const solved = picked !== undefined && choices[picked] === puzzle.answer;
  const feedback = solved ? puzzle.reason : picked !== undefined ? puzzle.hint : '';
  const board = useRef<HTMLDialogElement>(null);
  const questionId = useId();
  const speech = useRef(0);

  // The town speaker is for short labels and stops after 5.5 seconds.
  // Speak one clause at a time, discarding unfinished speech on a new tap.
  async function read(text: string) {
    if (!sound) return;
    const current = ++speech.current;
    for (const part of text.match(/[^，。？！]+[，。？！]?/g) ?? []) {
      if (speech.current !== current || document.hidden) return;
      audio.label(part);
      await labelFinished();
    }
  }

  useLayoutEffect(() => {
    const dialog = board.current!;
    dialog.showModal();
    return () => {
      ++speech.current;
      cancelLabel();
      dialog.close();
    };
  }, []);
  useEffect(() => {
    void read(puzzle.question);
  }, []);

  return (
    <dialog
      ref={board}
      className="think-game"
      aria-labelledby={questionId}
      onKeyDown={e => { if (e.key === 'Escape') e.stopPropagation(); }}
      onCancel={e => { e.preventDefault(); onClose(); }}
    >
      <header>
        <button
          className="think-round"
          type="button"
          aria-label={solved ? '听讲解' : '听题'}
          onClick={() => {
            if (!sound) setNotice(true);
            else void read(solved ? puzzle.reason : puzzle.question);
          }}
        >
          {sound ? <Volume2 /> : <VolumeX />}
        </button>
        <span>想一想<small>{id === 'creek' ? '溪谷开合桥' : tickets[id].title}</small></span>
        <button className="think-round" type="button" aria-label="关闭想一想" onClick={onClose}><X /></button>
      </header>
      <div className="think-body">
        <Pictures items={puzzle.pictures} />
        <h2 id={questionId}>{puzzle.question}</h2>
        <div className="think-answers">
          {choices.map(([label, ...icons], i) => (
            <button
              type="button"
              key={label}
              data-selected={i === picked ? (solved ? 'solved' : 'retry') : undefined}
              disabled={solved}
              onClick={() => {
                setNotice(false);
                pick(i);
                void read(choices[i] === puzzle.answer ? puzzle.reason : puzzle.hint);
              }}
            >
              {icons.length > 0 && <Pictures items={icons} />}
              {label}
              {solved && i === picked && <Check className="think-check" aria-hidden="true" />}
            </button>
          ))}
        </div>
        <div className="think-feedback" data-solved={solved} role="status" aria-live="polite">
          {feedback && <span>{solved ? <Check aria-hidden="true" /> : <Lightbulb aria-hidden="true" />}{feedback}</span>}
          {notice && <small>声音已关，可以在暂停菜单里开启。</small>}
        </div>
        {solved && (
          <button type="button" className="think-go" autoFocus onClick={onComplete}>
            继续 <ArrowRight aria-hidden="true" />
          </button>
        )}
      </div>
    </dialog>
  );
}
