import {useState} from 'react';
import {Volume2, RotateCcw} from 'lucide-react';
import {StoryArtwork} from './StoryScene';

type Card = {art: string; photo?: string; clip: string; title: string};
export function Retell({
  cards,
  listen,
  recall,
}: {
  cards: Card[];
  listen: (clip: string) => void;
  recall: (card?: Card) => void;
}) {
  // Let children tell an alternative sequence, then compare with the book.
  const [layout] = useState(() => (Math.random() < 0.5 ? [1, 2, 0] : [2, 0, 1]));
  const [order, setOrder] = useState<number[]>([]);
  const done = order.length === cards.length;
  return (
    <section className="retell" aria-label="看图讲给我听">
      <button className="retell-prompt" onClick={() => listen('talk-order')}>
        <Volume2 size={18} /> 按你的顺序点图讲故事
      </button>
      <div>
        {(done ? order : layout).map((i) => {
          const card = cards[i];
          const position = order.indexOf(i);
          return (
            <button
              key={i}
              aria-label={card.title}
              onClick={() => {
                if (position < 0) setOrder([...order, i]);
                recall(card);
                listen(card.clip);
              }}
            >
              <StoryArtwork name={card.art} photo={card.photo} />
              <b>{position < 0 ? '？' : position + 1}</b>
            </button>
          );
        })}
      </div>
      <span aria-live="polite">
        {done && (order.every((v, i) => v === i) ? '和书里的顺序一样！' : '换了顺序，故事会怎么变？')}
      </span>
      {order.length > 0 && (
        <button
          className="retell-reset"
          onClick={() => {
            setOrder([]);
            recall();
            listen('talk-order');
          }}
        >
          <RotateCcw size={16} /> 重新排
        </button>
      )}
    </section>
  );
}
