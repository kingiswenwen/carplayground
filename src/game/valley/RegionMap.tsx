import {useLayoutEffect, useRef} from 'react';
import {BookOpenCheck, CirclePlay, Flag, Lightbulb, MountainSnow, Sailboat, Sparkles, Sprout, Trophy, X} from 'lucide-react';
import {tickets, type ToyId} from '../playroom/shelf';
import {challenges, earned, regionHref, regions, totals, type Region} from './regions';
import {audio} from '../../services/audio';
import {cancelLabel} from '../../services/town-speech';
import './region-map.css';

const signs = [Sprout, Sailboat, MountainSnow];
export function RegionMap({region, model, thinking, toggle}: {
  region: Region; model: string; thinking: boolean; toggle: () => void;
}) {
  const counts = totals(region, model);
  const complete = counts.flag === region.stops.length;
  const next = regions[regions.indexOf(region) + 1];
  return <>
    <nav aria-label="按年龄选地图" className="town-regions">
      {regions.map((area, i) => {
        const Sign = signs[i];
        return <a key={area.id} href={regionHref(area, model)} data-region={area.id}
          aria-current={region === area ? 'page' : undefined}
          onClick={event => {
            if (region === area) event.preventDefault();
            audio.label(area.name + '，' + area.skill);
          }}>
          <Sign aria-hidden="true" />
          <span>{area.name}<small>{area.age}</small></span>
        </a>;
      })}
    </nav>
    <aside className="town-route" aria-label={region.name + '进度'}>
      <span className="town-goal">{thinking ? '选一站答题' : complete ? '全区通关' : region.skill}</span>
      <span aria-label={'通关 ' + counts.flag + ' 站'}><Flag />{counts.flag}/{region.stops.length}</span>
      <span aria-label={'完成 ' + counts.challenge + ' 个新挑战'}><Trophy />{counts.challenge}</span>
      {complete && next && !thinking &&
        <a className="next-region" href={regionHref(next, model)}>去{next.name} ›</a>}
    </aside>
    <button type="button" className="town-think" aria-pressed={thinking} onClick={toggle}>
      <Lightbulb aria-hidden="true" />{thinking ? '回到游戏' : '想一想'}
      <small>{counts.think}/{region.stops.length}</small>
    </button>
  </>;
}

export function Again({id, model, play, think, close}: {
  id: ToyId; model: string; play: (bonus: boolean) => void; think: () => void; close: () => void;
}) {
  const box = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = box.current!;
    node.showModal();
    audio.label('新挑战，' + challenges[id]);
    return () => { node.close(); cancelLabel(); };
  }, [id]);
  return <dialog ref={box} className="town-again" onCancel={close} aria-labelledby="again-title">
    <header><h2 id="again-title">{id === 'creek' ? '溪谷开合桥' : tickets[id].title}</h2>
      <button type="button" aria-label="关闭" onClick={close}><X /></button>
    </header>
    <button type="button" className="bonus" onClick={() => play(true)}>
      <Sparkles /><span>{earned(id, model, 'challenge') ? '再挑战' : '新挑战'}<small>{challenges[id]}</small></span>
    </button>
    <button type="button" onClick={() => play(false)}><CirclePlay />原玩法</button>
    <button type="button" onClick={think}><BookOpenCheck />想一想</button>
  </dialog>;
}
