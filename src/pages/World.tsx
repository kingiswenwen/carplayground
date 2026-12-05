import {ArrowRight} from '../components/TownIcons';
import {useSyncExternalStore, type CSSProperties} from 'react';
import {ActivityLinks} from '../components/ActivityLinks';
import {PlaySymbol} from '../components/PlaySymbol';
import {TownCarInvitation, TownHeading, TownImage, TownStories} from '../components/Town';
import {activeCar} from '../domain/active-car';
import {dispatchRoute} from '../domain/dispatch-route';
import {getTownPlace, townPlaces} from '../domain/town';

const compactTown = window.matchMedia('(max-width: 700px)');
const subscribeToTownWidth = (onChange: () => void) => {
  compactTown.addEventListener('change', onChange);
  return () => compactTown.removeEventListener('change', onChange);
};

export function World({sceneId}:{sceneId?:string}) {
  const compact=useSyncExternalStore(subscribeToTownWidth,()=>compactTown.matches);
  const place=sceneId?getTownPlace(sceneId):undefined;
  if(place)return <div className={`picture-world town-place place-${place.id}`} data-town-place={place.id}>
    <TownHeading title={place.name} description={place.invitation} back="#/explore"/>
    <div className="town-place-banner"><TownImage name={place.id} priority/><PlaySymbol name={place.symbol}/></div>
    {place.id==='parking'&&<a className="dispatch-invitation" href={`#${dispatchRoute}`}>
      <PlaySymbol name="flag"/><span><strong>小镇调度</strong><small>沿单行路试跑，给后来的车让路</small></span><ArrowRight aria-hidden="true"/>
    </a>}
    {place.id==='studio'&&<TownStories fromStudio/>}
    <ActivityLinks ids={place.activities} carId={activeCar()}/>
    <nav className="town-neighbours" aria-label="去别的地方">{townPlaces.filter(p=>p.id!==place.id).map(p=><a key={p.id} href={`#/explore/${p.id}`} aria-label={`去${p.name}`}><PlaySymbol name={p.symbol}/><span>{p.name}</span></a>)}</nav>
  </div>;
  return <div className="picture-world town-world">
    <TownHeading title="今天，小车想去哪儿？" description="选一座房子，开进一个小发现。"><TownCarInvitation/></TownHeading>
    <a className="town-primary-link creek-invitation" href="#/explore/creek"><PlaySymbol name="bridge"/><span>去溪谷帮小蓝车</span><ArrowRight aria-hidden="true"/></a>
    <div className="town-map" aria-label="汽车小镇六个地点">
      {!compact&&<TownImage name="town" className="town-map-art" priority alt="道路连着车展大厅、停车广场、修车工坊、泡泡洗车屋、科学公园和故事画室的微缩汽车小镇"/>}
      <nav className="town-destinations" aria-label="选择小镇地点">{townPlaces.map((place,index)=><a key={place.id} className={`town-destination town-destination-${place.id}`} href={`#/explore/${place.id}`} aria-label={place.name} style={{'--place-x':`${place.x}%`,'--place-y':`${place.y}%`} as CSSProperties}>
        {compact&&<TownImage name={place.id} className="town-mobile-building" priority={index<2} linkSymbol={place.symbol}/>}
        <span className="town-place-sign"><PlaySymbol name={place.symbol}/><span><strong>{place.name}</strong><small>{place.action}</small></span><ArrowRight aria-hidden="true"/></span>
      </a>)}</nav>
    </div>
    <TownStories/>
  </div>;
}
