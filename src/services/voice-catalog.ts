const clips = import.meta.glob<string>(
  ['../assets/story-books/*.mp3', '../assets/voices/*.mp3'],
  {eager: true, query: '?url', import: 'default'},
);

export function voiceUrl(id: string) {
  return clips[`../assets/voices/${id}.mp3`] ?? clips[`../assets/story-books/${id}.mp3`];
}
