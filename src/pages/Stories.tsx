import {FlowerVase} from '../components/FlowerVase';
import {endingLines, readerMission, readerTitles} from '../domain/reader';
import {StoryStepLink} from '../components/StoryStepLink';
import {SearchArea, HuntTools} from '../components/PictureHunt';
import {huntKey, type Hunt} from '../domain/picture-clues';
import {readRide, recentMoment, writeRide} from '../services/story-moments';
import {isStop} from '../domain/expeditions';
import {Retell} from '../components/Retell';
import {VoicePicker, type VoiceProps} from '../components/VoicePicker';
import {actions, lines} from '../domain/discovery';
import '../styles/family.css';
import {BookModel} from '../components/BookModel';
import {Token} from '../game/valley/Insignia';
import {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {ArrowLeft, ArrowRight, Volume2, VolumeX, Pause, RotateCcw, Check, Play} from 'lucide-react';
import {StoryArtwork, warmStoryArt} from '../components/StoryScene';
import '../styles/logbook.css';
import {readTrip, href} from '../game/valley/trip';
import {activeCar} from '../domain/active-car';
import {getStoryBook, getStoryChoice, type StoryChoice} from '../domain/story-books';
import {storyChoiceLine, storyLine, storyPlayLine} from '../domain/voice-lines';
import {audio} from '../services/audio';
import {db, safely, type StoryProgress} from '../services/storage';
import {
  bufferStoryProgress,
  pendingStoryProgress,
  releaseStoryProgress,
  storyPlayCompletion,
} from '../services/pending-story-progress';

const version = 1;

export function Story({
  settings,
  change,
  storyId,
  initialFrame,
  initialBranch,
  playedBranch,
  soundEnabled,
  backToStudio = false,
}: VoiceProps & {
  storyId: string;
  initialFrame?: number;
  initialBranch?: string;
  playedBranch?: string;
  soundEnabled: boolean;
  backToStudio?: boolean;
}) {
  const story = getStoryBook(storyId)!;
  const [draft] = useState(() => pendingStoryProgress(storyId, version, story.frames.length));
  const arrivalChoice = initialFrame === 2 ? getStoryChoice(story, initialBranch)?.id : undefined;
  const returnedChoice =
    initialFrame === 3 && playedBranch && storyPlayCompletion(storyId, playedBranch)
      ? getStoryChoice(story, playedBranch)?.id
      : undefined;
  const [frame, setFrame] = useState(initialFrame ?? draft?.frame ?? 0);
  const [choice, setChoice] = useState(returnedChoice ?? arrivalChoice ?? draft?.choice);
  const [completedChoice, setCompletedChoice] = useState(
    () =>
      returnedChoice ??
      (draft?.completedChoice && storyPlayCompletion(storyId, draft.completedChoice) !== false
        ? draft.completedChoice
        : undefined),
  );
  const [loaded, setLoaded] = useState(!!returnedChoice || (!!draft && initialFrame === undefined));
  const [finished, setFinished] = useState(draft?.finished ?? false);
  const [saveState, setSaveState] = useState<'saving' | 'saved' | 'failed'>('saving');
  const [readFailed, setReadFailed] = useState(false);
  const [readAttempt, setReadAttempt] = useState(0);
  const storageReady = useRef(false);
  const epoch = useRef(0);
  const saveAttempt = useRef(0);
  const requestedNarration = useRef(false);
  const [narration, setNarration] = useState(0);
  const [hunt, setHunt] = useState<Hunt>();
  const [recalled, setRecalled] = useState<{art: string; photo?: string}>();

  const [listening, setListening] = useState<string>();
  const voiceId = useRef(0);
  const reading = useRef(false);
  const turnDirection = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const focusNextFrame = useRef(false);
  const selected = getStoryChoice(story, choice);
  const sceneChoice = frame === 2 ? selected : undefined;
  const endChoice = frame === 3 && selected?.id === completedChoice ? selected : undefined;
  const current = sceneChoice?.result ?? story.frames[frame];
  const classic = new URLSearchParams(location.search).get('classic') === '1';
  const mission = readerMission(story, selected);
  const titles = readerTitles(story, mission);
  const panel = (option: StoryChoice) => storyId + '-' + (2 + story.choices.indexOf(option));
  const endArt = storyId === 'ST09' || storyId === 'ST01'
    ? storyId + '-3' : panel(mission);
  const taskArt = mission.id === 'backpack' ? 'seeds-backpack' : panel(mission);
  useEffect(() => {
    if (classic || !loaded) return;
    if (frame === 0) warmStoryArt(storyId + '-1');
    if (storyId === 'ST09' && frame < 2) warmStoryArt('seeds-backpack');
    if (frame < 2) for (const index of [2, 3]) warmStoryArt(storyId + '-' + index);
  }, [storyId, frame, classic, loaded]);
  const moment = !classic && endChoice ? recentMoment(endChoice.id) : undefined;
  const [ride] = useState(readRide);
  const resumeRide = endChoice && ride[0]?.stop === endChoice.id ? ride.length : 0;
  const picture = classic ? current.art : recalled?.art ??
    (frame < 2 ? storyId + '-' + frame : frame === 2 ? taskArt : endArt);
  const action = (option: StoryChoice) =>
    classic
      ? option.label
      : storyId === 'ST11' && option.activity === 'A02'
        ? '用两色轮印回信'
        : (actions[option.activity] ?? option.label);
  const ending = endingLines(story, mission, moment?.fact);
  const cue = hunt ? huntKey(storyId, hunt) : frame < 2 ? storyId + '-' + frame
    : frame === 2 ? 'go-' + mission.id : ending[ending.length - 1];
  const keys = frame === 3 ? [...(moment?.fact ? [moment.fact] : []), ...ending] : [cue];
  const currentText = !classic ? keys.map(key => lines[key]).join('') : (endChoice?.ending ?? current.text);
  const clip = !classic ? keys.map(key => 'talk-' + key).join('|')
    : endChoice ? storyPlayLine(story, endChoice, 'ending') : storyLine(story, sceneChoice?.id ?? frame);
  const latestCompletedChoice = (nextChoice?: string, remembered?: string) => {
    const candidate =
      getStoryChoice(story, nextChoice) ?? readerMission(story);
    if (!candidate) return;
    const complete = storyPlayCompletion(storyId, candidate.id) ?? remembered === candidate.id;
    return complete ? candidate.id : undefined;
  };
  const stopNarration = useCallback(() => {
    reading.current = false;
    voiceId.current++;
    audio.stop();
    setListening(undefined);
  }, []);
  const playNarration = useCallback(async (clip: string, requested: boolean) => {
    reading.current = false;
    const id = ++voiceId.current;
    setListening(clip);
    try {
      await (requested ? audio.playRequested(...clip.split('|')) : audio.play(...clip.split('|')));
    } finally {
      if (id === voiceId.current) setListening(undefined);
    }
  }, []);

  const consumeReturnStep = () => {
    if (initialFrame !== undefined && location.hash.startsWith(`#/stories/${storyId}?`)) {
      const origin = backToStudio ? '?origin=studio' : '';
      history.replaceState(
        history.state,
        '',
        `${location.pathname}${location.search}#/stories/${storyId}${origin}`,
      );
    }
  };

  const makeProgress = (
    nextFrame: number,
    nextFinished: boolean,
    nextChoice: string | undefined,
    completed: string | undefined,
  ): StoryProgress => ({
    storyId,
    version,
    frame: nextFrame,
    finished: nextFinished,
    updatedAt: new Date().toISOString(),
    ...(nextChoice && {choice: nextChoice}),
    ...(completed && completed === nextChoice && {completedChoice: completed}),
  });

  const persist = async (progress: StoryProgress) => {
    const attempt = ++saveAttempt.current;
    const currentEpoch = epoch.current;
    if (bufferStoryProgress(progress)) consumeReturnStep();
    setSaveState('saving');
    if (!storageReady.current) return;
    const saved = await safely(
      async () => {
        await db.storyProgress.put(progress);
        return true;
      },
      false,
      `story:${storyId}`,
    );
    if (saved) releaseStoryProgress(progress);
    if (currentEpoch !== epoch.current || attempt !== saveAttempt.current) return;
    if (saved) consumeReturnStep();
    setSaveState(saved ? 'saved' : 'failed');
  };

  useEffect(() => {
    const currentEpoch = ++epoch.current;
    void (async () => {
      const result = await safely(
        async () => ({saved: await db.storyProgress.get(storyId)}),
        null,
        `story:read:${storyId}`,
      );
      if (currentEpoch !== epoch.current) return;
      if (!result) {
        setReadFailed(true);
        setLoaded(true);
        return;
      }
      storageReady.current = true;
      const {saved} = result;
      const latestDraft = pendingStoryProgress(storyId, version, story.frames.length);
      const pending =
        latestDraft && (!saved || latestDraft.updatedAt >= saved.updatedAt) ? latestDraft : undefined;
      const previous = pending ?? saved;
      const requestedFrame = saveAttempt.current === 0 ? initialFrame : undefined;
      const rememberedFrame = previous?.frame;
      const restoredFrame =
        requestedFrame ??
        (rememberedFrame !== undefined && story.frames[rememberedFrame] ? rememberedFrame : 0);
      const nextFinished = !!(previous?.finished || saved?.finished);
      const requestedChoice =
        requestedFrame === 3 ? returnedChoice : requestedFrame === 2 ? arrivalChoice : undefined;
      const preferredChoice = requestedChoice ?? (!classic && requestedFrame !== undefined
        ? readerMission(story).id : getStoryChoice(story, previous?.choice)?.id);
      const nextCompleted = latestCompletedChoice(preferredChoice, previous?.completedChoice);
      const nextChoice = preferredChoice ?? nextCompleted;
      // Browser Back can restore the invitation saved just before play.
      // Only advance when this exact branch really finished.
      const nextFrame = !classic && restoredFrame === 2 && nextCompleted && nextCompleted === nextChoice
        ? 3 : restoredFrame;
      setReadFailed(false);
      setFrame(nextFrame);
      setChoice(nextChoice);
      setCompletedChoice(nextCompleted);
      setFinished(nextFinished);
      setLoaded(true);
      if (
        requestedFrame !== undefined ||
        nextFrame !== restoredFrame ||
        !previous ||
        nextCompleted !== previous.completedChoice ||
        (pending && pending.finished !== nextFinished)
      ) {
        void persist(makeProgress(nextFrame, nextFinished, nextChoice, nextCompleted));
      } else if (pending) void persist(pending);
      else {
        if (latestDraft) releaseStoryProgress(latestDraft);
        setSaveState('saved');
      }
    })();
    return () => {
      epoch.current++;
    };
  }, [storyId, initialFrame, arrivalChoice, returnedChoice, readAttempt]);

  const changeFrame = (nextFrame: number, nextFinished = finished, listen = false, nextChoice = choice) => {
    stopNarration();
    setHunt(undefined);
    setRecalled(undefined);
    if (listen) audio.prepareRequested();
    requestedNarration.current = listen;
    turnDirection.current = Math.sign(nextFrame - frame);
    focusNextFrame.current = nextFrame !== frame;
    const completed = latestCompletedChoice(nextChoice, completedChoice);
    const confirmedChoice = nextChoice ?? (!classic && nextFrame >= 2 ? mission.id : completed);
    setFrame(nextFrame);
    setChoice(confirmedChoice);
    setCompletedChoice(completed);
    setFinished(nextFinished);
    if (listen) setNarration((value) => value + 1);
    void persist(makeProgress(nextFrame, nextFinished, confirmedChoice, completed));
  };

  useLayoutEffect(() => {
    if (focusNextFrame.current) {
      focusNextFrame.current = false;
      heading.current?.focus({preventScroll: true});
    }
  }, [frame]);
  useEffect(() => {
    if (!loaded || reading.current) return;
    const requested = requestedNarration.current;
    requestedNarration.current = false;
    if (requested || soundEnabled) void playNarration(clip, requested);
  }, [loaded, clip, narration, soundEnabled, playNarration]);
  useEffect(
    () => () => {
      voiceId.current++;
      audio.stop();
    },
    [],
  );
  if (!loaded)
    return (
      <div className="pictorial-loading story-loading" data-route-pending role="status">
        <Token kind="book" />
        <span>故事正在打开…</span>
      </div>
    );

  // A first visit pauses at the fork. A completed branch can be heard all
  // the way through, including the player's own action and picture.
  const readFromStart = async () => {
    if (classic) {
      changeFrame(0, finished, true);
      return;
    }
    stopNarration();
    const id = ++voiceId.current;
    reading.current = true;
    setHunt(undefined);
    setRecalled(undefined);
    const chosen = selected && completedChoice === selected.id ? selected : frame === 3 ? mission : undefined;
    const memory = chosen && chosen.id === completedChoice ? recentMoment(chosen.id) : undefined;
    const pages = [
      {key: storyId + '-0', step: 0},
      {key: storyId + '-1', step: 1},
    ];
    if (chosen) {
      pages.push(
        {key:'go-' + chosen.id, step:2},
        ...[...(memory?.fact ? [memory.fact] : []), ...endingLines(story, chosen, memory?.fact)].map(key => ({key, step:3})),
      );
    }
    setListening('story');
    try {
      await audio.readPages(
        pages.map((page) => 'talk-' + page.key),
        (index) => {
          if (id !== voiceId.current) return;
          const step = pages[index].step;
          turnDirection.current = step === 0 ? -1 : 1;
          setFrame(step);
          setRecalled(step === 2 && memory?.photo ? {art: panel(mission), photo: memory.photo} : undefined);
          void persist(makeProgress(step, finished, choice, completedChoice));
        },
      );
    } finally {
      if (id === voiceId.current) {
        reading.current = false;
        setListening(undefined);
      }
    }
  };
  const updateHunt = (next?: Hunt) => {
    if (next && next.index === hunt?.index && next.found === hunt.found) {
      setHunt(next);
      return;
    }
    stopNarration();
    setHunt(next);
  };
  const model = classic ? activeCar() : readTrip().model;
  const shelf = classic
    ? '#/explore/studio'
    : backToStudio
      ? href('atlas', model) + '&area=shelf'
      : '#/stories';
  const playHref = (branch?: StoryChoice) =>
    `#/play/${branch?.activity ?? story.activity}?story=${storyId}&step=2&car=${model}${backToStudio ? '&origin=studio' : ''}${branch ? `&choice=${branch.id}` : ''}`;
  const listen = (id: string) =>
    listening === id || (id === clip && reading.current) ? stopNarration() : void playNarration(id, true);
  const speaking = !!clip && (listening === clip || listening === 'story');
  return (
    <div
      className="picture-story storybook-reader"
      data-edition={classic ? 'classic' : 'painted'}
      data-frame={frame}
      data-story={storyId}
      data-save={saveState}
      data-choice={choice}
    >
      <div className="storybook-top">
        <a
          className="picture-button wheel-key"
          data-town-back
          data-short="返回" href={backToStudio || !classic ? shelf : '#/explore'}
          aria-label={backToStudio ? '回到故事画室' : classic ? '回到探索' : '回到绘本架'}
        >
          <ArrowLeft />
        </a>
        <h1 className="port-title">{story.title}</h1>
        <div className="storybook-listening">
          {clip && (
            <button
              type="button"
              className="picture-button wheel-key"
              data-short={speaking ? '停止' : '听这一幕'} aria-label={speaking ? '停止朗读' : '听这一幕'}
              aria-pressed={speaking}
              onClick={() => listen(clip)}
            >
              {speaking ? <Pause /> : soundEnabled ? <Volume2 /> : <VolumeX />}
            </button>
          )}
          {clip && (
            <button
              type="button"
              className="picture-button wheel-key"
              data-short="从头听" aria-label="从头听"
              title="从头听"
              onClick={() => void readFromStart()}
            >
              <RotateCcw />
            </button>
          )}
        </div>
      </div>
      {!classic && <VoicePicker settings={settings} change={change} />}
      <div className="chapter-progress" aria-live="polite">
        <strong>第 {frame + 1} / {story.frames.length} 幕</strong>
        <span>{classic ? current.title : titles[frame]}</span>
      </div>
      {!classic && !hunt && <StoryStepLink key={frame}
        target={['.story-turn-button','.storybook-choices','.story-activity-link','.ending-next'][frame]}
        label={['往下看故事','去选任务','去玩游戏','看接下来的故事'][frame]}
      />}
      <article className="storybook-spread">
        <div className="story-picture storybook-picture" key={frame} data-turn={turnDirection.current}>
          {classic ? (
            <StoryArtwork key={picture} name={picture} priority />
          ) : (
            <div className="reader-picture">
              <StoryArtwork key={picture} name={picture} priority photo={recalled?.photo} />
              {hunt && <SearchArea book={storyId} hunt={hunt} update={updateHunt} />}
            </div>
          )}
          {classic && <BookModel activity={sceneChoice?.activity ?? story.activity} step={frame} />}
        </div>
        <div className="storybook-page">
          <h2 ref={heading} tabIndex={-1}>
            {hunt
              ? hunt.found
                ? '找到了！'
                : '在哪里呢？'
              : classic ? current.title : titles[frame]}
          </h2>
          <p className="storybook-narrative">{currentText}</p>
          {!classic && frame === 0 && (
            <HuntTools
              book={storyId}
              hunt={hunt}
              update={updateHunt}
              repeat={() => void playNarration(clip, true)}
            />
          )}
          {frame === 1 && (
            <div className="storybook-choices" aria-label="选择接下来怎么做" role="group">
              {story.choices.map((option) => {
                const optionClip = classic ? storyChoiceLine(story, option) : 'talk-go-' + option.id;
                return (
                  <div className="storybook-branch" key={option.id}>
                    <a
                      className="storybook-choice"
                      href={playHref(option)}
                      aria-current={selected?.id === option.id ? 'true' : undefined}
                      onClick={() =>
                        void persist(
                          makeProgress(
                            2,
                            finished,
                            option.id,
                            latestCompletedChoice(option.id, completedChoice),
                          ),
                        )
                      }
                    >
                      <StoryArtwork name={classic ? option.result.art : panel(option)} priority />
                      <span>{action(option)}</span>
                      <Play fill="currentColor" />
                    </a>
                    <button
                      type="button"
                      className="picture-button wheel-key"
                      aria-pressed={listening === optionClip}
                      data-short={listening === optionClip ? '停止' : '听选项'} aria-label={`${listening === optionClip ? '停止听' : '听选项'}：${action(option)}`}
                      onClick={() => listen(optionClip)}
                    >
                      {listening === optionClip ? <Pause /> : soundEnabled ? <Volume2 /> : <VolumeX />}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          {frame === 2 && (
            <a
              className="button primary story-activity-link"
              href={playHref(classic ? sceneChoice : mission)}
            >
              一起玩 · {classic ? (sceneChoice?.playLabel ?? story.playLabel) : action(mission)}
              <Play fill="currentColor" />
            </a>
          )}
          {!classic && frame === 3 && (
            <section className="retell-options">
              <div className="ending-next">
                {endChoice && (
                  <a className="extend-trip" href="#/stories/relay" onClick={() => {
                    if (!resumeRide && isStop(endChoice.id)) writeRide([moment ?? {stop: endChoice.id}]);
                    if (!finished) changeFrame(frame, true);
                  }}>
                    {resumeRide === 3 ? '回顾三站故事' : '接着编故事 · 去第 ' + (Math.max(1, resumeRide) + 1) + ' 站'} <ArrowRight size={20} />
                  </a>
                )}
                <a href={shelf} onClick={() => { if (!finished) changeFrame(frame, true); }}>
                  {backToStudio ? '读完回画室' : '读完回书架'} <ArrowRight size={18} />
                </a>
              </div>
              {storyId === 'ST09' && <FlowerVase />}
              <Retell
                key={mission.id}
                listen={listen}
                recall={setRecalled}
                cards={[
                  {art: storyId + '-0', title: story.frames[0].title, clip: 'talk-' + storyId + '-0'},
                  {
                    art: taskArt,
                    photo: moment?.photo,
                    title: action(mission),
                    clip: moment?.fact ? 'talk-' + moment.fact : 'talk-go-' + mission.id,
                  },
                  {art: endArt, title: titles[3], clip: ending.map(key => 'talk-' + key).join('|')},
                ]}
              />
              <button className="retell-again" onClick={() => changeFrame(1)}>
                换个办法再讲一次
              </button>
            </section>
          )}
          <div className="storybook-page-actions">
            {frame < 3 ? (
              <button
                className="button story-turn-button"
                type="button"
                onClick={() =>
                  changeFrame(frame + 1, finished, false, frame === 1 && !classic ? mission.id : choice)
                }
              >
                {frame === 1
                  ? classic
                    ? '先往下看'
                    : '下一幕'
                  : frame === 2
                    ? classic
                      ? '先看结尾'
                      : '看故事结局'
                    : '下一幕'}
                <ArrowRight />
              </button>
            ) : (
              <button
                className="button story-turn-button"
                type="button"
                aria-label={finished && saveState === 'saved' ? '故事的小脚印已记下' : '故事看完啦'}
                aria-disabled={finished}
                onClick={() => {
                  if (!finished) changeFrame(frame, true);
                }}
              >
                <Check />
                {finished ? '已读完' : '故事看完啦'}
              </button>
            )}
          </div>
        </div>
      </article>
      <div className="storybook-navigation">
        <button
          type="button"
          className="picture-button wheel-key"
          aria-label="上一幕" data-short="上一幕"
          disabled={frame === 0}
          onClick={() => changeFrame(frame - 1)}
        >
          <ArrowLeft />
        </button>
        <div className="story-progress" aria-label="故事进度">
          {story.frames.map((item, i) => (
            <button
              type="button"
              key={i}
              className="story-dot"
              aria-label={`第 ${i + 1} 幕：${classic ? (i === 2 && selected ? selected.result.title : item.title) : titles[i]}`}
              aria-current={frame === i ? 'step' : undefined}
              onClick={() => {
                if (i !== frame) changeFrame(i);
              }}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>
      {readFailed ? (
        <div className="activity-feedback pictorial-error">
          <span role="status">故事进度暂时没读到，可以先看。</span>
          <button
            className="button"
            onClick={() => {
              setReadFailed(false);
              setReadAttempt((attempt) => attempt + 1);
            }}
          >
            重新读取进度
          </button>
        </div>
      ) : saveState === 'failed' ? (
        <div className="activity-feedback pictorial-error">
          <span role="status">故事进度暂时没能保存。可以继续看，也可以重试。</span>
          <button
            className="picture-button wheel-key"
            aria-label="重试保存进度"
            onClick={() => void persist(makeProgress(frame, finished, choice, completedChoice))}
          >
            <RotateCcw />
          </button>
        </div>
      ) : (
        <span
          className={finished && frame === story.frames.length - 1 ? 'story-completion' : 'sr-only'}
          role="status"
        >
          {saveState === 'saving' ? '正在记下这一幕…' : finished ? '这段故事已经记在这台设备。' : ''}
        </span>
      )}
    </div>
  );
}
