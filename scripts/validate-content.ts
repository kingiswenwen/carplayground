import {assertIllustrationSubject} from './illustration-alpha';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import releaseData from '../content/r3.json';
import profiles from '../content/vehicle-profiles.json';
import nameAudio from '../content/vehicle-name-audio.json';
import voiceRecordings from '../content/voice-recordings.json';
import {checkStoryMedia} from './story-media';
import {checkStoryCatalog} from './story-catalog';
import {voiceInputs} from './voice-inputs';
import {exhibition,approvedIds} from '../content/showroom.mjs';
import review from '../content/vehicle-review.json';
import {registrySchema,releaseSchema} from '../src/domain/content-schema';
const content=registrySchema.parse(releaseData);
const visible=releaseSchema.parse(exhibition(releaseData));
if (!approvedIds.has('CAR01') || review.length!==content.cars.length || new Set(review.map(row=>row.id)).size!==review.length)
  throw Error('车型复核记录有缺失或重复');
for(const row of review){
  const asset=content.assets.find(a=>a.id==='model-'+row.id);
  const play=content.assets.find(a=>a.id==='model-play-'+row.id);
  const car=content.cars.find(c=>c.id===row.id);
  if (!car || car.catalogKey!==row.catalogKey || !asset || asset.sha256!==row.sha256 ||
     !play || play.sha256!==row.playSha256 || row.display!==approvedIds.has(row.id) || !row.note.trim() ||
     !/^https?:\/\//.test(row.photoPage)) throw Error('模型有变，需重新对照实车 '+row.id);
}
console.log('登记 '+review.length+' 款，展厅与玩法上架 '+visible.cars.length+' 款，下架 '+(review.length-visible.cars.length)+' 款。');

const profileIds=new Set(profiles.map(profile=>profile.id));
if(profiles.length!==content.cars.length||profileIds.size!==profiles.length)throw Error('车型资料清单缺失或重复');
const nameHashes=new Set<string>();
for(const car of content.cars){
  const profile=profiles.find(row=>row.id===car.id);
  if(!profile||profile.catalogKey!==car.catalogKey||!profile.bodyStyle.trim()||!profile.fact.trim()||new URL(profile.source).protocol!=='https:')throw Error('车型资料与审核车型或来源不匹配 '+car.id);
  const clip=content.assets.find(asset=>asset.id===car.audio)!;
  if(nameHashes.has(clip.sha256))throw Error('两辆车型共用了车名音频 '+car.id);
  nameHashes.add(clip.sha256);
  if(car.audio.startsWith('vehicle-name-')&&!Object.hasOwn(nameAudio.clips,car.audio))throw Error('车名语音缺少离线生成记录 '+car.id);
}
if (nameAudio.voice.model !== voiceRecordings.model || nameAudio.voice.revision !== voiceRecordings.revision ||
    nameAudio.voice.voice !== 'zf_001' || nameAudio.voice.voiceSha256 !== voiceRecordings.voices.zf_001.sha256) {
  throw Error('车型录音与绘本的声音版本不一致');
}
for(const [id,record] of Object.entries(nameAudio.clips)){
  const car=content.cars.find(car=>car.id===record.carId&&car.audio===id);
  const asset=content.assets.find(asset=>asset.id===id);
  if(!car||car.name!==record.text||!record.phonemes||!asset||asset.sha256!==record.sha256||asset.duration!==record.duration)throw Error('车名语音文件和生成记录不一致 '+id);
}
console.log(`${profiles.length} 款车型的科普来源和专属全名语音通过车型、文案与素材登记核对。`);

const storyAssets = path.resolve('src/assets/story-books');
const storyBooks = checkStoryCatalog();
const currentStories = new Set(storyBooks.map(story => story.id));
if (content.stories.some(story => !currentStories.has(story.id))) throw Error('保留旧绘本编号以兼容历史进度');
for (const book of storyBooks) {
  const artwork = new Set([book.cover, ...book.frames.map(frame => frame.art), ...book.choices.map(choice => choice.result.art)]);
  for (const art of artwork) {
    const artFile = await sharp(path.join(storyAssets, art + '.webp')).metadata();
    if (artFile.format !== 'webp' || artFile.width < 360 || artFile.height < 360) throw Error('绘本插画无效 ' + art);
  }
}
const recordingIndex = new Map(Object.entries(voiceRecordings.clips));
for (const {id, folder, text, voice} of voiceInputs) {
  if (!/^[\w-]+$/.test(id) || !text.trim()) throw Error('声音文案或编号无效 ' + id);
  const entry = recordingIndex.get(id);
  const bytes = await fs.readFile(path.join('src/assets', folder, id + '.mp3'));
  if (!entry || entry.voice !== voice || entry.textSha256 !== createHash('sha256').update(text).digest('hex') ||
      entry.sha256 !== createHash('sha256').update(bytes).digest('hex') || bytes.length < 1024) {
    throw Error('录音的声音或文案版本不一致 ' + id);
  }
  recordingIndex.delete(id);
}
if (recordingIndex.size) throw Error('存在未引用的录音记录');
console.log(`${storyBooks.length} 本绘本与 ${voiceInputs.length} 段新录音通过核对。`);

await checkStoryMedia();

const publicRoot = path.resolve('public');
for (const asset of content.assets) {
  const filename = path.resolve(publicRoot, asset.path);
  if (!filename.startsWith(publicRoot + path.sep)) throw new Error(`路径越界 ${asset.id}`);
  const bytes = await fs.readFile(filename);
  if (!bytes.length) throw new Error(`空素材 ${asset.id}`);
  if (createHash('sha256').update(bytes).digest('hex') !== asset.sha256) throw new Error(`哈希不匹配 ${asset.id}`);
  if(asset.kind==='font'&&(path.extname(filename)!=='.woff'||bytes.toString('ascii',0,4)!=='wOFF'))throw new Error(`字体格式无效 ${asset.id}`);
  if (asset.kind === 'image') {
    const meta = await sharp(bytes).metadata();
    if (meta.width !== asset.width || meta.height !== asset.height) throw new Error(`图片尺寸不匹配 ${asset.id}`);
  }
}
const origins=[...JSON.parse(await fs.readFile('content/model-renders.json','utf8')),...JSON.parse(await fs.readFile('content/retired-car-previews.json','utf8'))] as {origins?:{path:string;sha256:string}[]}[];
const published = new Set(content.assets.map(a => a.path));
for(const record of origins)for(const origin of record.origins||[]){if(!/^media\/rendered-cars\/car\d{2,3}-[\w-]+\.webp\.json$/.test(origin.path))throw Error('渲染来源路径无效');const bytes=await fs.readFile(path.join('public',origin.path));if(createHash('sha256').update(bytes).digest('hex')!==origin.sha256||!JSON.parse(bytes.toString()).prompt?.startsWith('Origin:'))throw Error('渲染来源凭据无效 '+origin.path);published.add(origin.path);}
async function verifyDirectory(folder:string):Promise<void>{for(const entry of await fs.readdir(path.join('public',folder),{withFileTypes:true})){const local=folder+'/'+entry.name;if(entry.isDirectory())await verifyDirectory(local);else if(!published.has(local))throw new Error(`未登记素材 ${local}`);}}
await verifyDirectory('media');
const sources=JSON.parse(await fs.readFile('content/play-cars-production.json','utf8')) as {id:string;tool:string;generatedFile:string;sheetSha256?:string;atlasFrame?:{row:number;columns:{side:number;top:number}};prompt:string;views:{side:string;top:string};wheels:{x:number;y:number;r:number}[];checks:{transparentExport:boolean;distinctGeneratedSheet:boolean;distinctVehicleFrame?:boolean;dimensions:number[]}}[];
if(!sources.length||new Set(sources.map(s=>s.id)).size!==sources.length||new Set(sources.map(s=>`${s.generatedFile}#${s.atlasFrame?.row||'whole'}`)).size!==sources.length)throw Error('保留跑车需要完整来源与独立图帧记录');
for(const source of sources)if(source.atlasFrame&&(!source.checks.distinctVehicleFrame||!source.sheetSha256?.match(/^[a-f0-9]{64}$/)||source.atlasFrame.row<1||source.atlasFrame.row>5||source.atlasFrame.columns.side!==1||source.atlasFrame.columns.top!==2))throw Error('玩具车图集来源或图帧无效 '+source.id);
for(const car of content.cars){
 if(car.game?.side.startsWith('render-'))continue;
 const source=sources.find(s=>s.id===car.id);
 if(!car.game||!source||source.tool!=='Built-in GPT Image'||!source.prompt||!source.checks.transparentExport||source.views.side!==car.game.side||source.views.top!==car.game.top||JSON.stringify(source.wheels)!==JSON.stringify(car.game.wheels))throw Error('游戏跑车与生成记录不一致 '+car.id);
 if(car.image!==car.game.side||car.showcaseImage!==car.game.side||car.views.some(v=>!v.image.startsWith('orbit-CAR')))throw Error('游戏界面仍引用旧车图 '+car.id);
 for(const id of [car.game.side,car.game.top]){
  const asset=content.assets.find(a=>a.id===id);
  if(!asset?.path.startsWith('media/play-cars/'))throw Error('游戏车素材目录错误 '+id);
  const raw=await sharp(path.join('public',asset.path)).ensureAlpha().raw().toBuffer();
  let clear=0;for(let i=3;i<raw.length;i+=4)if(raw[i]<10)clear++;
  if(clear<1000*450*.15)throw Error('车辆缺少实际透明背景 '+id);
  if(id===car.game.side){
   const alpha=(x:number,y:number)=>raw[(Math.round(y)*1000+Math.round(x))*4+3]||0;
   for(const point of car.hotspots)if(point.x<=0||point.x>=1||point.y<=0||point.y>=1||alpha(point.x*1000,point.y*450)<100)throw Error('部件中心落在透明区域 '+car.id+' '+point.id);
   for(const wheel of car.game.wheels){
    if(wheel.r<.06||wheel.r>.13||alpha(wheel.x*1000,wheel.y*450)<100)throw Error('轮子中心或半径无效 '+car.id);
    let solid=0;for(let angle=0;angle<12;angle++){const a=angle*Math.PI/6;if(alpha(wheel.x*1000+Math.cos(a)*wheel.r*750,wheel.y*450+Math.sin(a)*wheel.r*750)>100)solid++;}
    if(solid<10)throw Error('轮子轮廓注册偏离实际图像 '+car.id);
   }
  }
 }
}
console.log(`内容 ${content.id} 验证通过：${visible.cars.length} 款在展车型 / ${visible.activities.length} 活动，透明度、引用、来源、文件与 SHA-256 一致。`);

const models=JSON.parse(await fs.readFile('content/vehicle-models.json','utf8')) as {id:string;catalogKey:string;file:string;sha256:string;bytes:number;playFile?:string;playBytes?:number;playSha256?:string;source:{origin?:string;designSha256?:string;url:string;author:string;license:string;licenseUrl:string;modifications:string}}[];
if(models.length!==content.cars.length||content.cars.some(c=>!models.some(m=>m.id===c.id))||new Set(models.map(m=>m.id)).size!==models.length)throw Error('车型模型记录缺失或重复');
for(const [label,values]of [['车型模型系列',models.map(m=>m.catalogKey)],['模型文件',models.map(m=>m.file)],['模型内容',models.map(m=>m.sha256)],['模型来源',models.map(m=>m.source.url)]] as const)if(new Set(values).size!==values.length)throw Error(label+'重复');
const miniature=JSON.parse(await fs.readFile('content/miniature-town.json','utf8'));
const street=content.assets.find(a=>a.id==='town-miniature'&&a.kind==='model');
if(!street||street.path!=='media/models/street.glb'||miniature.path!==street.path||miniature.sha256!==street.sha256||
   miniature.bytes!==(await fs.stat(path.join('public',street.path))).size||miniature.triangles>100000||
   !miniature.instances.sails||!miniature.instances.wash||!miniature.instances.mud)
  throw Error('微缩街区的模型、面数或素材记录不一致');
if(content.assets.filter(a=>a.kind==='model'&&a!==street&&!a.id.startsWith('model-play-')).length!==models.length)throw Error('模型清单与素材登记不一致');
for(const model of models){
 const source=model.source;
 const project='https://github.com/kingiswenwen/carplayground';
 const studio=source.origin==='studio';
 const credited=studio
   ? source.author==='汽车小镇' && source.license==='项目自制' && source.licenseUrl===project &&
     source.url===project+'/blob/dev/public/'+model.file && /^[a-f0-9]{64}$/.test(source.designSha256||'')
   : source.origin===undefined && source.url.startsWith('https://sketchfab.com/3d-models/') &&
     ['CC BY 4.0','CC BY-SA 4.0','CC0 1.0'].includes(source.license) && source.licenseUrl.startsWith('https://creativecommons.org/');
 if(!content.cars.some(c=>c.id===model.id&&c.catalogKey===model.catalogKey)||!/^media\/models\/car\d{2,3}\.glb$/.test(model.file)||!source.author||!credited||!source.modifications)throw Error('车型模型来源与署名不完整 '+model.id);
 const b=await fs.readFile(path.join('public',model.file));if(b.toString('utf8',0,4)!=='glTF'||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length||b.length!==model.bytes||createHash('sha256').update(b).digest('hex')!==model.sha256)throw Error('模型文件损坏 '+model.id);
 if(studio){
   const extras=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString()).asset.extras;
   if(!extras||extras.author!==source.author||extras.model!==model.id||extras.designSha256!==source.designSha256||
      !Number.isInteger(extras.parts)||extras.parts<1)throw Error('自制模型的源文件记录不匹配 '+model.id);
 }
 if(model.playFile){const lod=await fs.readFile(path.join('public',model.playFile));if(lod.length!==model.playBytes||createHash('sha256').update(lod).digest('hex')!==model.playSha256||!content.assets.some(a=>a.id==='model-play-'+model.id&&a.sha256===model.playSha256))throw Error('玩法模型哈希不一致 '+model.id);}
 const gltf=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());if((gltf.buffers||[]).some((b:{uri?:string})=>b.uri)||(gltf.images||[]).some((i:{uri?:string})=>i.uri))throw Error('模型含外部运行时依赖 '+model.id);
}
console.log(`源档案 ${models.length} 款独立车型 GLB、来源署名与文件哈希一致。`);

const turnarounds=JSON.parse(await fs.readFile('content/car-turnarounds-production.json','utf8')) as {id:string;tool:string;generatedFile:string;sheetSha256:string;prompt:string;views:{id:string;image:string}[]}[];
if(turnarounds.length!==sources.length||new Set(turnarounds.map(s=>s.id)).size!==turnarounds.length||new Set(turnarounds.map(s=>s.generatedFile)).size!==turnarounds.length||new Set(turnarounds.map(s=>s.sheetSha256)).size!==turnarounds.length)throw Error('保留跑车需要独立生成的多角度车辆记录');
for(const car of content.cars.filter(c=>!c.game?.side.startsWith('render-'))){const source=turnarounds.find(s=>s.id===car.id);if(!car.game?.orbit||!source||source.tool!=='Built-in GPT Image'||!source.prompt||JSON.stringify(car.game.orbit)!==JSON.stringify(source.views)||car.game.orbit.map(v=>v.id).join(',')!=='front-left,front,front-right,left,rear,right')throw Error('多角度车图与来源记录不一致 '+car.id);for(const view of car.game.orbit){const asset=content.assets.find(a=>a.id===view.image);if(!asset?.path.startsWith('media/car-turnarounds/')||asset.width!==800||asset.height!==480||!car.views.some(v=>v.id===view.id&&v.image===view.image))throw Error('多角度车图引用错误 '+car.id);}}
console.log(`保留的${turnarounds.length}款历史GPT多角度来源与当前图像引用一致。`);

const renders=JSON.parse(await fs.readFile('content/model-renders.json','utf8')) as {id:string;sourceModelSha256:string;assets:{id:string;sha256:string}[];wheels:unknown[];bounds:number[];triangles:number}[];
for(const car of content.cars.filter(c=>c.game?.side.startsWith('render-'))){const record=renders.find(r=>r.id===car.id),model=models.find(m=>m.id===car.id);if(!record||!model||record.sourceModelSha256!==model.sha256||record.triangles<100||record.bounds.some(n=>!Number.isFinite(n)||n<=0)||!record.assets.some(a=>a.id===car.game!.side)||!record.assets.some(a=>a.id===car.game!.top))throw Error('模型衍生预览不完整 '+car.id);for(const image of record.assets){if(!content.assets.some(a=>a.id===image.id&&a.sha256===image.sha256))throw Error('模型渲染素材登记不一致 '+image.id);}}
console.log(`${renders.length}款模型衍生预览通过来源模型哈希与引用核对。`);

const illustrations=JSON.parse(await fs.readFile('content/catalog-illustrations.json','utf8')) as {id:string;tool:string;prompt:string;generatedFile:string;sheetSha256:string;editedFrom?:{asset:string;sha256:string};atlasFrame:{index:number;columns:number;rows:number};asset:string;sha256:string;reference:string}[];
if(new Set(illustrations.map(row=>row.id)).size!==illustrations.length)throw Error('新增车型插画记录重复');
for(const row of illustrations){
 const car=content.cars.find(car=>car.id===row.id),asset=content.assets.find(asset=>asset.id===row.asset);
 if(row.editedFrom&&(row.editedFrom.asset!==row.asset||!row.editedFrom.sha256.match(/^[a-f0-9]{64}$/)))throw Error('车型插画编辑来源无效 '+row.id);
 if(!car||car.illustrationImage!==row.asset||row.tool!=='Built-in GPT Image'||row.reference!==car.reference||!row.prompt||!row.generatedFile||!row.sheetSha256.match(/^[a-f0-9]{64}$/)||row.atlasFrame.index<0||row.atlasFrame.index>=row.atlasFrame.rows*row.atlasFrame.columns||!asset||asset.sha256!==row.sha256||asset.width!==1000||asset.height!==450)throw Error('新增车型GPT插画与来源不一致 '+row.id);
 const {data,info}=await sharp(path.join('public',asset.path)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 let transparent=0,opaque=0;for(let i=3;i<data.length;i+=4){if(data[i]<10)transparent++;if(data[i]>240)opaque++;}
 if(transparent<info.width*info.height*.2||opaque<info.width*info.height*.07)throw Error('新增车型插画透明背景或主体无效 '+row.id);
 assertIllustrationSubject(data,info.width,info.height,row.id);
}
for(const car of content.cars)if(car.illustrationImage&&!illustrations.some(row=>row.id===car.id))throw Error('车型插画缺少GPT生成来源 '+car.id);
console.log(`${illustrations.length}款新增GPT车型插画通过图帧、引用、透明度与哈希核对。`);
