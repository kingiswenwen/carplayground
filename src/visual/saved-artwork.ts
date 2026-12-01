import {assetUrl} from '../domain/content';
import type {Mark} from '../services/storage';

export const studioStickers=['leaf','sun','star'] as const;
export type StudioSticker=typeof studioStickers[number];
export function studioSticker(shape:Mark['shape']):StudioSticker|undefined{
  return studioStickers.find(id=>id===shape);
}
export function studioStickerUrl(shape:StudioSticker){
  return assetUrl(`poster-scene-${shape}`);
}

const stickerHue:Record<StudioSticker,number>={leaf:84,sun:42,star:16};
export function studioStickerFilter(shape:StudioSticker,color:string){
  const hue=color==='#477da8'?203:color==='#6e9154'?99:16;
  return `hue-rotate(${hue-stickerHue[shape]}deg)`;
}
export function getMarkIllustration(mark:Mark):{url:string;filter?:string}|undefined{
  if(mark.art==='paper-sticker'){
    const shape=studioSticker(mark.shape);
    if(shape)return {url:studioStickerUrl(shape),filter:studioStickerFilter(shape,mark.color)};
  }
  if(mark.art==='showroom-prop'){
    const prop=mark.shape==='sun'?'lamp':mark.shape==='stripe'?'flag':mark.shape==='leaf'?'tree':undefined;
    if(prop)return {url:assetUrl('salon-scene-'+prop)};
  }
}
