import {CarThumbnail} from '../../components/CarImage';
import {Check, Play} from '../../components/TownIcons';
import type {Control, Outcome, Scenario} from './rules';
import '../../styles/test-track.css';

type Track = NonNullable<Scenario['testTrack']>;

export function TrackCar({image, body, wheels}: {image?: string; body: string; wheels: string}) {
  return <span className="test-track-car" data-body={body} data-wheels={wheels} aria-hidden="true">
    <span className="test-track-body">{image && <CarThumbnail imageId={image}/>}</span>
    <span className="test-track-axle"/>
    <span className="test-track-wheel"/><span className="test-track-wheel"/>
  </span>;
}

export function TrackObstacles({track, blocked, at, previous}: {
  track: Track;
  blocked?: Outcome['blocked'];
  at: string;
  previous?: string;
}) {
  const obstacles = track === 'ramp' ? ['窄门', '台阶'] : ['小弯', '低横杆'];
  return <div className="test-track-scenery" aria-hidden="true">
    <div className="test-track-lane"/>
    {obstacles.map((name, index) => {
      const road = index === 0 ? 'entry-junction' : 'junction-finish';
      const state = blocked?.road === road ? 'blocked' : (at === 'finish' || at === 'junction' && index === 0) ? 'passed' : 'waiting';
      return <span key={road} className="test-track-obstacle" data-state={state} data-previous={previous === road}>
        <span className="test-track-piece"/>
        <span className="test-track-label">{state === 'passed' && <Check/>}{name}</span>
        {state === 'blocked' && <span className="test-track-contact"/>}
      </span>;
    })}
    <span className="test-track-finish-stripe"/>
  </div>;
}

export function TrackBench({controls, choices, moving, complete, select, test}: {
  controls: readonly Control[];
  choices: Readonly<Record<string, string>>;
  moving: boolean;
  complete: boolean;
  select: (control: string, choice: string) => void;
  test: () => void;
}) {
  return <div className="test-track-bench">
    {controls.map(control => <fieldset key={control.id} disabled={moving}>
      <legend>{control.title}</legend>
      <div className="test-track-parts" data-control={control.id}>
        {control.options.map(option => <button key={option.id} type="button" className="test-track-part"
          data-part={option.id} aria-pressed={choices[control.id] === option.id}
          onClick={() => select(control.id, option.id)}>
          <span className="test-track-part-shape" aria-hidden="true"/>
          <span>{option.title}</span>
          {choices[control.id] === option.id && <Check aria-hidden="true"/>}
        </button>)}
      </div>
    </fieldset>)}
    {!complete && <button className="button primary test-track-run" type="button" disabled={moving} onClick={test}><Play/>试跑</button>}
  </div>;
}
