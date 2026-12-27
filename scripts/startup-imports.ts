import type {Plugin} from 'vite';
import sharp from 'sharp';
import path from 'node:path';

/** Start only the current route's static imports together, without modulepreload's
 * failed-resource cache on WebKit. Native import failures retain the normal
 * page/entry recovery; optional pages and the 3D engine remain lazy. */
export function startupImports():Plugin {
 let base='./';
 let entryArt='', favicon='';
 return {
  name:'native-route-startup',
  async configResolved(config){
   base=config.base;
   // Pin the native and web launch marks to a single original 3D render.
   const source=path.join(config.root,'ios/Assets.xcassets/TownIcon.appiconset/AppIcon.png');
   const bytes=await sharp(source).resize(480,480).webp({quality:87}).toBuffer();
   favicon='data:image/webp;base64,'+(await sharp(source).resize(64,64).webp().toBuffer()).toString('base64');
   entryArt='data:image/webp;base64,'+bytes.toString('base64');
  },
  transformIndexHtml:{order:'post',handler(source,context){
   const html=source.replaceAll('data:application/x-town-car,',favicon)
    .replaceAll('data:application/x-town-car-preview,',entryArt);
   if(!context.bundle)return html;
   const bundle=context.bundle;
   const routes:Record<string,string[]>={};
   for(const name of ['Browse','Playroom','World','StoryLibrary','Stories','Parent','Valley']){
    const entry=Object.values(bundle).find(chunk=>chunk.type==='chunk'&&chunk.facadeModuleId?.replaceAll('\\','/').endsWith(name==='Valley'?'/src/game/valley/Valley.tsx':`/src/pages/${name}.tsx`));
    if(!entry||entry.type!=='chunk')continue;
    const seen=new Set<string>();
    const visit=(file:string)=>{if(seen.has(file))return;const chunk=bundle[file];if(chunk?.type!=='chunk')return;seen.add(file);chunk.imports.forEach(visit);};
    visit(entry.fileName);routes[name]=[...seen].map(file=>base+file);
   }
   const startup=`const routes=${JSON.stringify(routes)};
const path=(location.hash.slice(1).split('?')[0]||'/explore').replace(/\\/+$/,'')||'/explore';
const classic=new URLSearchParams(location.search).get('classic')==='1'||new URLSearchParams(location.hash.split('?')[1]).has('classic');
const route=path==='/explore/motors'?'Browse':(path.startsWith('/explore')||path.startsWith('/play/'))&&!classic?'Valley':path==='/welcome'||path.startsWith('/cars')||path==='/garage'?'Browse':path.startsWith('/play/')&&new URLSearchParams(location.hash.split('?')[1]).has('story')?'':path.startsWith('/play/')||path==='/explore/creek'?'Playroom':path.startsWith('/explore')?'World':path==='/stories'||path==='/stories/relay'?'StoryLibrary':path.startsWith('/stories/')?'Stories':path==='/parent'?'Parent':'';
for(const url of routes[route]||[])import(url).catch(()=>{});`;
   // Run before the entry module, while keeping the encoding declaration first.
   return html.replace(/(<meta\s+charset=["'][^"']+["']\s*\/?>)/i,tag=>`${tag}\n<script type="module">${startup}</script>`);
  }},
 };
}
