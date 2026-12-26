// Includes the three narrators' vehicle labels. Classic recordings are separate.
const files = import.meta.glob<string>('../assets/talk/*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
});
export const talkUrl = (id: string) => files[`../assets/talk/${id}.mp3`];
