import previews from '../visual/reader-previews';
import {useState} from 'react';
import {PlaySymbol} from './PlaySymbol';

const illustrations = import.meta.glob<string>(['../assets/story-books/*.webp', '../assets/pages/*.webp'], {
  eager: true,
  query: '?url',
  import: 'default',
});

export function warmStoryArt(name: string) {
  const url = illustrations['../assets/pages/' + name + '.webp'] ?? illustrations['../assets/story-books/' + name + '.webp'];
  if (!url) return;
  const image = new Image();
  image.fetchPriority = 'low';
  image.src = url;
}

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
  const preview = (previews as Record<string,string>)[name];
  return (
    <span
      className="storybook-art"
      style={preview ? {backgroundImage:'url(data:image/webp;base64,'+preview+')',backgroundSize:'cover',backgroundPosition:'center'} : undefined}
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
