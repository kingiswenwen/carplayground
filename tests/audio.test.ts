import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {Howler} from 'howler';
import type {HowlOptions} from 'howler';

const harness = vi.hoisted(() => ({clips: [] as {options: HowlOptions; stop: ReturnType<typeof vi.fn>; unload: ReturnType<typeof vi.fn>}[]}));
// Exercise error handling without making this unit test compile the generated MP3 URL catalogue.
const voiceUrl = vi.hoisted(() => vi.fn());
vi.mock('../src/services/voice-catalog', () => ({voiceUrl}));

vi.mock('howler', () => ({
  Howler: {volume: vi.fn(), ctx: {resume: () => Promise.resolve()}},
  Howl: class {
    stop = vi.fn();
    unload = vi.fn();
    play = vi.fn();
    constructor(public options: HowlOptions) {harness.clips.push(this);}
  },
}));
import {audio} from '../src/services/audio';

beforeEach(() => {
  audio.stop();
  harness.clips.length = 0;
  vi.stubGlobal('document', {hidden: false});
  audio.setEnabled(true);
});
afterEach(() => {audio.stop(); vi.restoreAllMocks(); vi.unstubAllGlobals();});

it('音频上下文无法恢复时结束队列并显示可重试提示', async () => {
  vi.spyOn(Howler.ctx, 'resume').mockRejectedValueOnce(new Error('Suspended audio context'));
  await audio.play('vehicle-name-CAR05', 'vehicle-name-CAR09');
  expect(audio.getError()).toContain('点“重听”再试一次');
  expect(harness.clips).toHaveLength(1);
  expect(harness.clips[0].unload).toHaveBeenCalledOnce();
});

it('取消仍在加载的声音会结束播放队列，不依赖Howler稍后发出stop事件', async () => {
  let settled = false;
  const pending = audio.play('vehicle-name-CAR05', 'vehicle-name-CAR09').then(() => {settled = true;});
  const clip = harness.clips[0];
  audio.stop();
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(settled).toBe(true);
  await pending;
  expect(clip.unload).toHaveBeenCalledOnce();
  expect(harness.clips).toHaveLength(1);
});

it('旧声音迟到的结束或错误不会影响新队列，也不会显示旧错误', async () => {
  const previous = audio.play('vehicle-name-CAR05', 'vehicle-name-CAR09');
  const old = harness.clips[0];
  const next = audio.play('vehicle-name-CAR05');
  old.options.onloaderror?.(1, 'late failure');
  old.options.onend?.(1);
  await previous;
  expect(audio.getError()).toBe('');
  expect(harness.clips).toHaveLength(2);
  expect(harness.clips[1].unload).not.toHaveBeenCalled();
  harness.clips[1].options.onend?.(2);
  await next;
  expect(harness.clips[1].unload).toHaveBeenCalledOnce();
});


it('先完整结束一段录音，才播放下一段', async () => {
  const pending = audio.play('vehicle-name-CAR05', 'vehicle-name-CAR09');
  await Promise.resolve();
  expect(harness.clips).toHaveLength(1);
  expect(harness.clips[0].options.src).toEqual([expect.stringContaining('vehicle-name-CAR05')]);
  expect(harness.clips[0].stop).not.toHaveBeenCalled();
  harness.clips[0].options.onend?.(1);
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(harness.clips).toHaveLength(2);
  expect(harness.clips[1].options.src).toEqual([expect.stringContaining('vehicle-name-CAR09')]);
  harness.clips[1].options.onend?.(2);
  await pending;
});

it('指定录音不存在时提示重试，不会调用设备声音', async () => {
 const synth={getVoices:vi.fn(),speak:vi.fn(),cancel:vi.fn()};
 vi.stubGlobal('window',{speechSynthesis:synth});
 await audio.play('parked');
 expect(voiceUrl).toHaveBeenCalledWith('parked');
 expect(synth.getVoices).not.toHaveBeenCalled();
 expect(synth.speak).not.toHaveBeenCalled();
 expect(harness.clips).toHaveLength(0);
 expect(audio.getError()).toContain('声音暂时没找到');
});

it('主动点听可以播放一遍，随后自动引导仍保持静音', async () => {
 audio.setEnabled(false);
 await audio.play('vehicle-name-CAR05');expect(harness.clips).toHaveLength(0);
 const requested=audio.playRequested('vehicle-name-CAR05','vehicle-name-CAR09');
 expect(harness.clips).toHaveLength(1);
 harness.clips[0].options.onend?.(1);await new Promise(resolve=>setTimeout(resolve,0));
 expect(harness.clips).toHaveLength(2);
 harness.clips[1].options.onend?.(2);await requested;
 await audio.play('vehicle-name-CAR05');expect(harness.clips).toHaveLength(2);
});

it('主动点听加载期间取消后，迟到声音不能恢复播放或继续队列', async () => {
 audio.setEnabled(false);
 const requested=audio.playRequested('vehicle-name-CAR05','vehicle-name-CAR09');const clip=harness.clips[0];
 audio.stop();clip.options.onend?.(1);clip.options.onloaderror?.(1,'late failure');
 await requested;
 expect(harness.clips).toHaveLength(1);expect(clip.unload).toHaveBeenCalledOnce();expect(audio.getError()).toBe('');
});

it('静音时主动听车名仍用指定的录音，后续自动播放保持静音', async () => {
 audio.setEnabled(false);
 const requested=audio.playRequested('vehicle-name-CAR05');
 expect(harness.clips[0].options.src).toEqual([expect.stringContaining('vehicle-name-CAR05')]);
 harness.clips[0].options.onend?.(1);
 await requested;
 await audio.play('vehicle-name-CAR09');
 expect(harness.clips).toHaveLength(1);
});

it('接龙按实际开播切换插画，中途换人时停止旧故事，不从上一页接读', async () => {
  const page = vi.fn();
  audio.setVoice('female', 'Vivian');
  const task = audio.readPages(['talk-ST01-0', 'talk-did-ribbon', 'talk-ribbon-photo'], page);
  const first = harness.clips[0];
  expect(first.options.src).toEqual([expect.stringContaining('ST01-0-Vivian.mp3')]);
  expect(page).not.toHaveBeenCalled();
  first.options.onplay?.(1);
  expect(page).toHaveBeenLastCalledWith(0);
  first.options.onend?.(1);
  await Promise.resolve();
  const second = harness.clips[1];
  second.options.onplay?.(2);
  expect(page).toHaveBeenLastCalledWith(1);
  audio.setVoice('female', 'Uncle_fu');
  second.options.onend?.(2);
  await task;
  expect(harness.clips).toHaveLength(2);
  const sample = audio.playRequested('talk-preview');
  expect(harness.clips[2].options.src).toEqual([expect.stringContaining('preview-Uncle_fu.mp3')]);
  harness.clips[2].options.onend?.(3);
  await sample;
  audio.setVoice('female');
});
