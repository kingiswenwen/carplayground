import {Check, Lightbulb, Search, Volume2, X} from 'lucide-react';
import {pictureClues, type Hunt} from '../domain/picture-clues';
import './picture-hunt.css';

type HuntProps = {book: string; hunt: Hunt; update: (next: Hunt | undefined) => void};
export function SearchArea({book, hunt, update}: HuntProps) {
  const current = pictureClues[book][hunt.index];
  const [x, y, width, height] = current.where;
  return (
    <div className="hunt-layer" data-hint={hunt.hint} data-found={hunt.found}>
      <button
        type="button"
        className="hunt-surface"
        tabIndex={-1}
        aria-label="提示大概位置"
        onClick={() => update({...hunt, hint: true})}
      />
      <button
        type="button"
        className="hunt-object"
        aria-label={current.name}
        style={{left: x + '%', top: y + '%', width: width + '%', height: height + '%'}}
        onClick={() => update({...hunt, found: true})}
      >
        {hunt.found && <Check strokeWidth={3} />}
      </button>
    </div>
  );
}
export function HuntTools({
  book,
  hunt,
  update,
  repeat,
}: {
  book: string;
  hunt?: Hunt;
  update: HuntProps['update'];
  repeat: () => void;
}) {
  if (!hunt)
    return (
      <button
        className="hunt-tool"
        type="button"
        onClick={() => update({index: 0, hint: false, found: false})}
      >
        <Search /> 看图找一找
      </button>
    );
  const next = hunt.index + 1;
  return (
    <div className="hunt-tools">
      <button type="button" className="hunt-tool" aria-label="重听图片线索" onClick={repeat}>
        <Volume2 />
      </button>
      {!hunt.found && !hunt.hint && (
        <button type="button" className="hunt-tool" onClick={() => update({...hunt, hint: true})}>
          <Lightbulb />
          给个提示
        </button>
      )}
      {hunt.found && next < pictureClues[book].length && (
        <button
          type="button"
          className="hunt-tool"
          onClick={() => update({index: next, hint: false, found: false})}
        >
          <Search />
          再找一个
        </button>
      )}
      <button type="button" className="hunt-tool" onClick={() => update(undefined)}>
        <X />
        回到故事
      </button>
    </div>
  );
}
