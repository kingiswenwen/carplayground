import {useState} from 'react';
import {assetUrl} from '../domain/content';
import {getTownPlace, type TownId} from '../domain/town';
import {PlaySymbol} from './PlaySymbol';

/** Offline renders use the same toy kit as the live street. The link and its
 * name remain available even if the optional artwork cannot be downloaded. */
export function Diorama({id, lazy = false}: {id: TownId | 'creek'; lazy?: boolean}) {
  const [failed, setFailed] = useState('');
  return (
    <span className="town-diorama" aria-hidden="true">
      {failed === id ? (
        <PlaySymbol name={getTownPlace(id)?.symbol ?? 'bridge'} />
      ) : (
        <img
          key={id}
          width="864"
          height="576"
          alt=""
          draggable={false}
          loading={lazy ? 'lazy' : 'eager'}
          src={assetUrl('diorama-' + id)}
          onError={() => setFailed(id)}
        />
      )}
    </span>
  );
}
