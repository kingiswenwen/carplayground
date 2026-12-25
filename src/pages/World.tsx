import {ActivityLinks} from '../components/ActivityLinks';
import {Diorama} from '../components/Diorama';
import {TownStories} from '../components/Town';
import {activeCar} from '../domain/active-car';
import {getTownPlace, townPlaces} from '../domain/town';
import {DriveMat} from '../game/playroom/DriveMat';
import {featured} from '../game/playroom/shelf';
import '../styles/playroom.css';

function Districts() {
  return (
    <nav className="motor-districts" aria-label="选择小镇地点">
      {townPlaces.map((p) => (
        <a key={p.id} href={`#/explore/${p.id}`}>
          <Diorama id={p.id} lazy />
          {p.name}
          <span aria-hidden="true">›</span>
        </a>
      ))}
    </nav>
  );
}
export function World({sceneId, sound}: {sceneId?: string; sound: boolean}) {
  const place = sceneId ? getTownPlace(sceneId) : undefined;
  if (place)
    return (
      <div className="motor-world" data-town-place={place.id}>
        <header className="motor-room-head district-head">
          <a className="motor-round" aria-label="回到小镇" data-town-back href="#/explore">
            ←
          </a>
          <div>
            <div className="motor-kicker">
              <i /> 小车俱乐部 · TOWN GUIDE
            </div>
            <h1>{place.name}</h1>
            <p>{place.invitation}</p>
          </div>
          <Diorama id={place.id} />
        </header>
        <ActivityLinks ids={place.activities} />
        {place.id === 'parking' && (
          <>
            <div className="motor-shelf-head">
              <h2>小镇指挥站</h2>
            </div>
            <ActivityLinks ids={['D01', 'D02', 'D03']} />
          </>
        )}
        {place.id === 'studio' && <TownStories fromStudio />}
        <div className="motor-shelf-head">
          <h2>逛逛别的地方</h2>
        </div>
        <Districts />
      </div>
    );
  return (
    <div className="motor-world">
      <DriveMat sound={sound} carId={activeCar()} />
      <section aria-labelledby="pick-toy">
        <div className="motor-shelf-head">
          <div>
            <h2 id="pick-toy">更多汽车玩具</h2>
          </div>
          <span className="motor-rule" />
          <span className="motor-count">6 个推荐</span>
        </div>
        <ActivityLinks ids={featured} />
      </section>
      <section>
        <div className="motor-shelf-head">
          <div>
            <h2>逛遍汽车小镇</h2>
          </div>
          <span className="motor-rule" />
        </div>
        <Districts />
      </section>
      <TownStories />
    </div>
  );
}
