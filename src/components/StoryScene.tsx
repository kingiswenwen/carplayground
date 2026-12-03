import {useState} from 'react';
import {PlaySymbol} from './PlaySymbol';

const illustrations = import.meta.glob<string>('../assets/story-books/*.webp', {eager: true, query: '?url', import: 'default'});

export function StoryArtwork({name, priority = false}: {name: string; priority?: boolean}) {
  const [failed, setFailed] = useState(false);
  const source = illustrations[`../assets/story-books/${name}.webp`];
  return <span className="storybook-art" data-unavailable={failed}>
    {source && !failed
      ? <img src={source} alt="" draggable={false} loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'} onError={() => setFailed(true)}/>
      : <PlaySymbol name="book"/>}
  </span>;
}
