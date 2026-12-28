import {StoryStepLink} from '../components/StoryStepLink';
import {SaveStory, StoryAlbums} from '../components/StoryAlbums';
import {db, safely} from '../services/storage';
import {useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronRight,
  Flower2,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {StoryArtwork} from '../components/StoryScene';
import {VoicePicker, type VoiceProps} from '../components/VoicePicker';
import {storyBooks} from '../domain/story-books';
import {actions, lines} from '../domain/discovery';
import {
  invitation,
  replayPages,
  routesAfter,
  stopHref,
  stopInfo,
  type Stop,
} from '../domain/expeditions';
import {clearStop, readOffset, readRide, rememberStop, saveOffset, unfinishedStop, writeRide} from '../services/story-moments';
import {readTrip} from '../game/valley/trip';
import {audio} from '../services/audio';
import '../styles/story-library.css';

export function stopTitle(stop: Stop) {
  return stop === 'ink'
    ? '用轮印写回信'
    : stop === 'chimes'
      ? '听桥的回声'
      : actions[stopInfo(stop).choice.activity];
}
function speak(key: string) {
  return audio.playRequested('talk-' + key);
}

export default function StoryLibrary({relay, settings, change}: VoiceProps & {relay: boolean}) {
  const album = relay ? new URLSearchParams(location.hash.split('?')[1]).get('album') : null;
  const [loading, setLoading] = useState(!!album);
  const [unavailable, fail] = useState(false);
  const [ride, setRide] = useState(() => (album ? [] : readRide()));
  const [offset, rotate] = useState(readOffset);
  const [pending, choose] = useState(() => album ? undefined : unfinishedStop(ride));
  const shuffle = (index: number) => {
    saveOffset(index);
    rotate(index);
  };
  const [active, select] = useState(ride.length - 1);
  const [listening, setListening] = useState(false);
  const [sentence, show] = useState('');
  const token = useRef(0);
  const complete = ride.length === 3;
  useEffect(() => {
    if (!album) return;
    let live = true;
    void safely(() => db.albums.get(album), undefined, 'albums').then((item) => {
      if (!live) return;
      if (item) {
        setRide(item.pages);
        select(0);
      } else fail(true);
      setLoading(false);
    });
    return () => {
      live = false;
    };
  }, [album]);
  const scene = pending && stopInfo(pending);
  const opening = scene && !ride.length ? scene.book.id + '-0' : undefined;
  const lead = pending && invitation(ride, pending);
  const narration = [opening, lead].filter(Boolean).map(key => 'talk-' + key);
  const options = routesAfter(ride, offset);
  const canShuffle = routesAfter(ride, offset + 1).some((stop) => !options.includes(stop));
  const model = readTrip().model;
  const cue = ride.length === 0 ? 'firstChoice' : complete ? 'finish' : 'next';
  const stop = () => {
    token.current++;
    audio.stop();
    setListening(false);
    show('');
  };
  const read = async () => {
    if (listening) {
      stop();
      return;
    }
    const take = ++token.current;
    setListening(true);
    const track = replayPages(ride);
    try {
      await audio.readPages(
        track.map((part) => 'talk-' + part.key),
        (i) => {
          if (take !== token.current) return;
          select(track[i].page);
          show(track[i].key);
        },
      );
    } finally {
      if (take === token.current) {
        setListening(false);
        show('');
      }
    }
  };
  useEffect(() => {
    if (!settings.sound || album) return;
    if (!relay) {
      void audio.play('talk-library');
      return () => audio.stop();
    }
    const last = ride.at(-1);
    if (lead) void audio.play(...narration);
    else void audio.play(...(last ? ['talk-did-' + last.stop] : []), 'talk-' + cue);
    return () => audio.stop();
  }, [relay, settings.sound, ride, cue, album, lead]);
  useEffect(
    () => () => {
      token.current++;
      audio.stop();
    },
    [],
  );
  const current = ride[active];
  const printed = current && stopInfo(current.stop);
  const introduction =
    sentence && !sentence.startsWith('did-') && sentence !== current?.fact && sentence !== 'dayEnd';
  if (loading || unavailable)
    return (
      <div className="story-library" role="status">
        {loading ? (
          '故事正在打开…'
        ) : (
          <a className="button" href="#/stories">
            这本故事暂时没找到，回绘本架
          </a>
        )}
      </div>
    );
  return (
    <div className="story-library">
      <div className="library-title">
        <a
          href={relay ? '#/stories' : '#/explore'}
          className="wheel-key"
          data-short={relay ? '书架' : '首页'} aria-label={relay ? '回到绘本架' : '回到小镇'}
        >
          <ArrowLeft />
        </a>
        <h1>{album ? '我编的故事' : relay ? '故事接龙' : '小镇绘本架'}</h1>
        <button
          className="wheel-key"
          data-short="听玩法" aria-label="听一听怎么玩"
          onClick={() => {
            stop();
            if (relay && lead) void audio.playRequested(...narration);
            else void speak(relay ? cue : 'library');
          }}
        >
          {settings.sound ? <Volume2 /> : <VolumeX />}
        </button>
      </div>
      <VoicePicker
        settings={settings}
        change={(patch) => {
          stop();
          change(patch);
        }}
      />
      {!relay ? (
        <>
          <a href="#/stories/relay" className="library-ride">
            <span className="library-stack">
              {[0, 1, 2].map((i) => (
                <StoryArtwork key={i} name={['ST03-2', 'ST02-3', 'ST08-3'][i]} photo={ride[i]?.photo} />
              ))}
            </span>
            <span>
              <strong>{ride.length === 3 ? '我的故事接龙' : ride.length ? '接着编故事' : '故事接龙'}</strong>
              <small>{complete ? '三站已完成，回顾自己的故事' : pending ? '继续第 ' + (ride.length + 1) + ' 站 · ' + stopTitle(pending) : ride.length ? '已完成 ' + ride.length + ' 站，去第 ' + (ride.length + 1) + ' 站' : '选三站，编一本自己的绘本'}</small>
            </span>
            <ChevronRight />
          </a>
          <a className="flower-link" href="#/stories/flowers"><Flower2 />插花</a>
          <StoryAlbums />
          <div className="library-books">
            {storyBooks.map((b, i) => (
              <div className="library-volume" key={b.id}>
                <a href={'#/stories/' + b.id + '?step=0'}>
                  <StoryArtwork name={b.id + '-0'} priority={i < 4} />
                  <strong>{b.title}</strong>
                  {b.id === 'ST09' && <span className="flower-tag">种花 · 结尾可插花</span>}
                </a>
                <button type="button" data-short="试听" aria-label={'试听' + b.title} onClick={() => void speak(b.id + '-0')}>
                  {settings.sound ? <Volume2 /> : <VolumeX />}
                </button>
              </div>
            ))}
          </div>
        </>
      ) : (
        <section className="ride-table">
          <div className="ride-progress" role="status">
            <strong>{complete ? '3 / 3 站 · 故事完成啦！' : '第 ' + (ride.length + 1) + ' / 3 站'}</strong>
            <span>{complete ? (album ? '点图片回顾每一站' : '从头听一遍，或收藏这本故事') :
              pending ? '先听故事，再去帮忙' : ride.length ? '上一站完成，选下一站' : '选一张图，开始接龙'}</span>
          </div>
          {pending && scene && lead ? (
            <article className="ride-scene">
              <StoryArtwork name={scene.book.id + '-' + scene.panel} priority />
              <div>
                <h2>{scene.choice.result.title}</h2>
                <p aria-live="polite">{opening && lines[opening]}{lines[lead]}</p>
                <a className="ride-resume" href={stopHref(pending, model)} onClick={stop}>
                  去帮忙 · {stopTitle(pending)} <ArrowRight size={20} />
                </a>
                <div className="ride-actions">
                  <button type="button" onClick={() => {
                    stop();
                    if (settings.sound) void audio.playRequested(...narration);
                    else change({sound: true});
                  }}>
                    <Volume2 /> {settings.sound ? '听这一幕' : '开声听故事'}
                  </button>
                  <button type="button" onClick={() => {stop(); clearStop(); choose(undefined);}}>
                    <Shuffle /> 换个任务
                  </button>
                </div>
              </div>
              <StoryStepLink target=".ride-resume" label="去帮忙" />
            </article>
          ) : <>
            {!album && <StoryStepLink
              key={ride.length}
              target={complete ? '.ride-playback' : '.ride-pick'}
              label={complete ? '听故事或收藏' : '去选第 ' + (ride.length + 1) + ' 站'}
            />}
            <div className="ride-pages" aria-label="我的故事">
              {[0, 1, 2].map((i) => {
                const moment = ride[i];
                if (!moment)
                  return (
                    <div className="ride-place" key={i} aria-current={i === ride.length ? 'step' : undefined}>
                      {i + 1}
                    </div>
                  );
                const {book, panel} = stopInfo(moment.stop);
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={i === active}
                    onClick={() => {
                      stop();
                      select(i);
                      void audio.playRequested(
                        ...(moment.fact ? ['talk-' + moment.fact] : []),
                        'talk-did-' + moment.stop,
                      );
                    }}
                  >
                    <StoryArtwork name={book.id + '-' + panel} photo={moment.photo} priority />
                    <strong>{stopTitle(moment.stop)}</strong>
                  </button>
                );
              })}
            </div>
            {current && printed && listening && (
              <div className="ride-playing">
                <StoryArtwork
                  name={printed.book.id + '-' + (introduction ? 0 : printed.panel)}
                  photo={introduction ? undefined : current.photo}
                  priority
                />
              </div>
            )}
            {current && (
              <div className="ride-account" data-finished={complete}>
                <div className="ride-playback">
                  <button type="button" className="ride-read" onClick={() => void read()}>
                    {listening ? <Pause /> : <Play fill="currentColor" />}
                    {listening ? '停一下' : '从头听'}
                  </button>
                  {complete && !album && <SaveStory pages={ride} />}
                </div>
                {complete && !listening ? (
                  <ol className="ride-recap" aria-label="三站故事回顾">
                    {ride.map(({stop, fact}, i) => (
                      <li key={stop} aria-current={active === i ? 'step' : undefined}>
                        <strong>第 {i + 1} 站 · {stopTitle(stop)}</strong>
                        {(fact ? lines[fact] : '') + lines['did-' + stop]}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p aria-live="polite">
                    {sentence ? lines[sentence] : (current.fact ? lines[current.fact] : '') + lines['did-' + current.stop]}
                  </p>
                )}
              </div>
            )}
            <div className="ride-invite">
              <h2>{complete ? '你最想讲哪一段？' : '选第 ' + (ride.length + 1) + ' 站'}</h2>
              {!complete && canShuffle && (
                <button
                  type="button"
                  onClick={() => {
                    stop();
                    shuffle(offset + (ride.length ? 1 : 3));
                  }}
                >
                  <Shuffle />
                  换一组
                </button>
              )}
            </div>
            {!complete && (
              <div className="ride-choices">
                {options.map((choice) => {
                  const {book, panel} = stopInfo(choice);
                  const line = invitation(ride, choice);
                  return (
                    <div className="ride-option" key={choice}>
                      <button className="ride-pick" type="button" data-choice={choice} aria-label={stopTitle(choice)}
                        onClick={() => {
                          stop();
                          rememberStop(choice);
                          choose(choice);
                          window.scrollTo(0, 0);
                        }}>
                        <StoryArtwork name={book.id + '-' + panel} priority />
                        <strong>
                          {stopTitle(choice)}
                          <ArrowRight />
                        </strong>
                        <span className="ride-lead">{lines[line]}</span>
                      </button>
                      <button
                        onClick={() => {
                          stop();
                          void speak(line);
                        }}
                        data-short="听听" aria-label={'听听' + stopTitle(choice)}
                      >
                        {settings.sound ? <Volume2 /> : <VolumeX />}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
            {ride.length > 0 && (
              <div className="ride-actions">
                {!album && (
                  <button
                    onClick={() => {
                      stop();
                      const shorter = ride.slice(0, -1);
                      writeRide(shorter);
                      rotate(0);
                      setRide(shorter);
                      select(shorter.length - 1);
                    }}
                  >
                    <ArrowLeft />
                    换掉最后一站
                  </button>
                )}
                {album ? (
                  <a href="#/stories/relay">回到接龙</a>
                ) : (
                  <button
                    onClick={() => {
                      stop();
                      writeRide([]);
                      setRide([]);
                      select(-1);
                      shuffle(offset + 3);
                    }}
                  >
                    <RotateCcw />
                    重新编
                  </button>
                )}
                <a href="#/stories">
                  <BookOpen />
                  绘本架
                </a>
              </div>
            )}
          </>}
        </section>
      )}
    </div>
  );
}
