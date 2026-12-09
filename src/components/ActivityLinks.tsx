import type {CSSProperties} from 'react';
import {activeCar} from '../domain/active-car';
import {Cover} from '../game/playroom/PaperArt';
import {stationInfo, stationNumber, tickets, toyHref, type ToyId} from '../game/playroom/shelf';
import '../styles/playroom.css';

export function ActivityLinks({ids, carId = activeCar()}: {ids: readonly ToyId[]; carId?: string}) {
  return (
    <div className="motor-cards">
      {ids.map((id) => {
        const t = tickets[id],
          place = stationInfo[t.station];
        return (
          <a
            key={id}
            href={toyHref(id, carId)}
            className="motor-card"
            aria-label={t.title}
            style={{'--stop-ink': place.ink, '--stop-paper': place.paper} as CSSProperties}
          >
            <div className="motor-card-art">
              <Cover station={t.station} toy={id} />
              <span className="motor-card-index" aria-hidden="true">
                Nº {stationNumber(t.station)}
              </span>
            </div>
            <div className="motor-card-copy">
              <strong>{t.title}</strong>
              <span>{place.label}</span>
              <i aria-hidden="true">▶</i>
            </div>
          </a>
        );
      })}
    </div>
  );
}
