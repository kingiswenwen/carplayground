import {useEffect, useState} from 'react';
import {Bookmark, Check, ChevronLeft, ChevronRight, Play} from 'lucide-react';
import {isCompleteRide, stopInfo, type Moment} from '../domain/expeditions';
import {newSessionId} from '../domain/session-id';
import {db, safely, type Album} from '../services/storage';
import {StoryArtwork} from './StoryScene';

export function SaveStory({pages}: {pages: Moment[]}) {
  const [status, setStatus] = useState<'idle' | 'busy' | 'saved' | 'failed'>('idle');
  const [id] = useState(newSessionId);
  async function save() {
    if (status === 'busy' || status === 'saved' || !isCompleteRide(pages)) return;
    setStatus('busy');
    const ok = await safely(
      async () => {
        await db.albums.put({id, createdAt: new Date().toISOString(), pages});
        return true;
      },
      false,
      'album:' + id,
    );
    setStatus(ok ? 'saved' : 'failed');
  }
  const label = {idle: '收藏这本', busy: '正在收藏', saved: '已放上绘本架', failed: '收藏失败，点我重试'}[status];
  return (
    <button
      type="button"
      className="save-ride"
      aria-label={label}
      disabled={status === 'busy' || status === 'saved'}
      onClick={() => void save()}
    >
      {status === 'saved' ? <Check /> : <Bookmark />}
      <span role="status">
        {label}
      </span>
    </button>
  );
}

export function StoryAlbums() {
  const [offset, setOffset] = useState(0);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [error, fail] = useState(false);
  const [attempt, retry] = useState(0);
  const count = 3;
  useEffect(() => {
    let active = true;
    void safely(
      () =>
        db.albums
          .orderBy('createdAt')
          .reverse()
          .offset(offset)
          .limit(count + 1)
          .toArray(),
      undefined,
      'albums',
    ).then((rows) => {
      if (active) {
        fail(!rows);
        if (rows) setAlbums(rows);
      }
    });
    return () => {
      active = false;
    };
  }, [offset, attempt]);
  if (error)
    return (
      <button type="button" className="button" onClick={() => retry((a) => a + 1)}>
        重新读取我的故事
      </button>
    );
  if (!albums.length) return null;
  return (
    <section className="my-tales" aria-label="我编的故事">
      <div>
        <h2>我编的故事</h2>
        {offset > 0 && (
          <button aria-label="上一组收藏故事" onClick={() => setOffset(offset - count)}>
            <ChevronLeft />
          </button>
        )}
        {albums.length > count && (
          <button aria-label="下一组收藏故事" onClick={() => setOffset(offset + count)}>
            <ChevronRight />
          </button>
        )}
      </div>
      <div className="tale-strip">
        {albums.slice(0, count).map(({id, pages, createdAt}) => (
          <a key={id} href={'#/stories/relay?album=' + encodeURIComponent(id)}>
            <span className="tale-strip-art">
              {pages.map(({stop, photo}) => {
                const {book, panel} = stopInfo(stop);
                return <StoryArtwork key={stop} name={book.id + '-' + panel} photo={photo} />;
              })}
            </span>
            <strong>
              <Play fill="currentColor" size={17} />
              {stopInfo(pages[0].stop).book.title}
            </strong>
            <small>{new Date(createdAt).toLocaleDateString('zh-CN')}</small>
          </a>
        ))}
      </div>
    </section>
  );
}
