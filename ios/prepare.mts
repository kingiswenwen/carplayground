// Run from the repository root. The app and its Xcode build use no npm packages.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import sharp from 'sharp';
import {tickets} from '../src/game/playroom/shelf.ts';
import {voiceAssetId,vehicleTypeLine} from '../src/domain/voice-lines.ts';
import {exportCar} from './scene.mts';
import {exportStreet} from './street.mts';

const read = async name => JSON.parse(await fs.readFile('content/'+name+'.json','utf8'));
const content = await read('r3'), books = await read('story-books');
const profiles = await read('vehicle-profiles'), models = await read('vehicle-models');
const renders = await read('model-renders'), paints = await read('viewer-paints');
const out='ios/TownContent';
const source = new Map(content.assets.map(a=>[a.id,'public/'+a.path]));
const audio = new Set<string>();
const images = new Map<string,string>();
const cars=content.cars.map(c=>{
 const info=profiles.find(p=>p.id===c.id), model=models.find(m=>m.id===c.id);
 const {author,url,license,licenseUrl,modifications}=model.source;
 const typeAudio=vehicleTypeLine(info.bodyStyle);
 audio.add(c.audio);audio.add(typeAudio);
 for(const view of ['front-left','side','top']){
  const a=renders.find(r=>r.id===c.id).assets.find(a=>a.id.endsWith('-'+view));
  images.set(c.id+'-'+view,'public/'+a.path);
 }
 return {id:c.id,name:c.name,brand:c.brand,model:c.model,audio:c.audio,typeAudio,body:info.bodyStyle,
  fact:info.fact,reference:info.source,author,url,license,licenseUrl,modifications,wheels:c.game.wheels};
});
// Use the current toy-world illustrations instead of the retired board captures.
const covers = {
 creek:'park', H03:'theatre-wash', L02:'rain-rescue', T02:'gift-bridge', T03:'kite-fork', H02:'kite-friend',
 E01:'market-parking', M01:'market-yield', M02:'market-crossing', M03:'parking', L03:'night-return',
 E02:'theatre-ride', C02:'gift-birthday', C03:'roll-start', H01:'gift-detour', L01:'seeds-backpack',
 S03:'rain-home', S01:'roll-compare', P01:'poster-track', S02:'night-beam', C01:'market-opening',
 A01:'poster-camera', A02:'poster-blank', T01:'roll-choice', T04:'roll-repair', E03:'seeds-crossing',
 M04:'market-ending', D01:'seeds-cover', D02:'garage-home', D03:'rain-cover'
};
const toys=Object.entries(tickets).map(([id,ticket])=>{
 audio.add('toy-'+id);
 if(!covers[id])throw Error('No art for '+id);
 return {id,...ticket,cover:covers[id]};
});
for(const book of books){
 if(book.frames.length!==4||book.choices.length!==2)throw Error(book.id);
 for(const key of [book.cover,...book.frames.map(f=>f.art),...book.choices.map(c=>c.result.art)]){
  images.set(key,'src/assets/story-books/'+key+'.webp');
 }
 book.frames.forEach((_,i)=>audio.add('reader-'+book.id+'-'+i));
 for(const c of book.choices){
  if(!tickets[c.activity])throw Error(c.activity);
  const key=book.id+'-'+c.id;
  audio.add('reader-'+key);audio.add('branch-'+key);
  for(const part of ['intro','progress','success','ending'])audio.add('scene-'+key+'-'+part);
 }
}
for(const img of ['town','showroom','garage-home','studio','park','workshop','wash','parking']){
 images.set(img,'public/media/town/'+img+'.webp');
}
for(const f of await fs.readdir('public/media/play-icons'))if(f.endsWith('.webp')){
 images.set('icon-'+path.parse(f).name,'public/media/play-icons/'+f);
}
await fs.rm(out,{force:true,recursive:true});
await fs.mkdir(out,{recursive:true});
for(const toy of toys)if(!images.has(toy.cover))throw Error(toy.id+' missing illustration');
for(const [key,file] of images)await fs.copyFile(file,out+'/'+key+'.webp');
for(const key of audio)for(const voice of ['female','male'] as const){
 const id=voiceAssetId(key,voice);
 const file=source.get(id)||'src/assets/'+(id.startsWith('reader-')&&voice==='female'?'story-books':'voices')+'/'+id+'.mp3';
 await fs.copyFile(file,out+'/'+key+'-'+voice+'.mp3');
}
await sharp('public/media/town/showroom.webp').resize(1024,1024).removeAlpha().png().toFile('ios/Assets.xcassets/AppIcon.appiconset/AppIcon.png');
await fs.writeFile(out+'/library.json',JSON.stringify({cars,books,toys,release:content.id}));
console.log(cars.length,'cars,',books.length,'books,',toys.length,'toys,',audio.size*2,'recordings');
for(const spec of models){
 const bytes=await fs.readFile('public/'+spec.file);
 if(createHash('sha256').update(bytes).digest('hex')!==spec.sha256)throw Error(spec.id);
 await exportCar(spec,paints[spec.id],bytes,out+'/'+spec.id);
}
await exportStreet(out);
console.log('Finished offline library');
