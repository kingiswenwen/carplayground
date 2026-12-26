import {useState} from 'react';
import {PlaySymbol} from './PlaySymbol';

const illustrations = import.meta.glob<string>(['../assets/story-books/*.webp', '../assets/pages/*.webp'], {
  eager: true,
  query: '?url',
  import: 'default',
});

export function StoryArtwork({
  name,
  priority = false,
  photo,
  alt = '',
}: {
  name: string;
  priority?: boolean;
  photo?: string;
  alt?: string;
}) {
  const [failed, setFailed] = useState('');
  const printed =
    illustrations[`../assets/pages/${name}.webp`] ?? illustrations[`../assets/story-books/${name}.webp`];
  const source = photo && photo !== failed ? photo : printed;
  return (
    <span
      className="storybook-art"
      data-unavailable={!source || failed === source}
      data-photo={!!photo && photo === source}
    >
      {source && failed !== source ? (
        <img
          src={source}
          alt={alt}
          draggable={false}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          onError={() => setFailed(source)}
        />
      ) : (
        <PlaySymbol name="book" />
      )}
    </span>
  );
}
