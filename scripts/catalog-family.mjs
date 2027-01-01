import * as T from 'three';
import {compactPrimitive} from '@gltf-transform/functions';
import {fitCabin} from './catalog-cabins.mjs';
import {detailFrame} from './catalog-details.mjs';
import {panelSurface,rectangularLights} from './catalog-panels.mjs';
import {finish,lampCover,removeAccessory,removeComponents,separateWindows,smoothIslands,softenPanels,splitFinish} from './catalog-surfaces.mjs';

export const familyRepairs={
 CAR208:'Separated Tucson lamp covers from the glazing, detailed the indicator lenses and fitted five split spokes.',
 CAR214:'Retained the fitted Forester glazing, separated the headlamp lenses, detailed the rear lamps and fitted split five-spoke wheels.',
 CAR270:'Softened the Fortuner door reflections, restored the headlight surrounds and rear lamps and fitted six two-tone spokes.',
 CAR307:'Smoothed the Tiggo wheel arches and side panels, fitted optics and rear lamps, a cabin and ten-spoke alloys.',
 CAR309:'Removed the luggage from the Caprice roof, retained the rack and detailed the lamps, glass and wheel covers.',
 CAR312:'Stitched eight Onix panes, smoothed the hood, roof and doors, separated the glazing and front and rear lenses and fitted five two-tone spokes.',
 CAR313:'Fitted the C3 Picasso cabin, refined the doors, windows and rear clusters and fitted four split spokes.',
 CAR315:'Reworked the Journey window tint and lamp chambers, smoothed the body and fitted broad five-spoke wheels.',
 CAR316:'Separated the Linea headlight optics, improved the doors, glazing and rear trim and fitted seven spokes.',
 CAR318:'Restored the Tipo headlamp chambers and tail lenses, toned the grille and fitted five pairs of two-tone spokes.',
};

export function repairFamily(id,doc,scene){
 const build={CAR208:tucson,CAR214:forester,CAR270:fortuner,CAR307:tiggo,CAR309:caprice,
  CAR312:onix,CAR313:picasso,CAR315:journey,CAR316:linea,CAR318:tipo};
 build[id](doc,scene);
}

// Reconnect shading at exporter seams first. On the large doors, blend
// neighbouring normals within the panel but leave the sharp folds alone.
function panels(root,name,cut=.8){
 smoothIslands(root,name,cut);
 softenPanels(root,name,n=>Math.abs(n.z)>.73 || n.y>.79);
 smoothIslands(root,name,cut);
}

// Some doors are a fan of long triangles from a small handle recess
// to a distant sill. Use the slope of the measured side profile rather
// than propagating the handle normals across the entire door. A point
// on the shoulder gradually transitions to the original roof shading.
function sideProfile(doc,scene,paint,{start,end,bottom,belt,half,peak,curve,arch=0,flare=0}){
 const {center,unit}=detailFrame(doc,scene),{smoothstep}=T.MathUtils;
 for(const node of doc.getRoot().listNodes())for(const p of node.getMesh()?.listPrimitives()??[]){
  if(p.getMaterial()?.getName()!==paint)continue;
  const world=new T.Matrix4().fromArray(node.getWorldMatrix());
  const out=new T.Matrix3().getNormalMatrix(world),back=out.clone().invert();
  const pos=p.getAttribute('POSITION'),normal=p.getAttribute('NORMAL');
  for(let i=0;i<pos.getCount();i++){
   const {x,y,z}=new T.Vector3(...pos.getElement(i,[])).applyMatrix4(world).sub(center).divideScalar(unit);
   const side=Math.sign(z),n=new T.Vector3(...normal.getElement(i,[])).applyNormalMatrix(out);
   // Reverse-wound triangles need the same shading after the renderer
   // flips the normal when looking at their back face.
   const sign=Math.sign(n.z*side);
   const weight=smoothstep(x,start,start+55)*(1-smoothstep(x,end-55,end))
    *smoothstep(y,bottom,bottom+20)*(1-smoothstep(y,belt,belt+16))
    *smoothstep(Math.abs(z),half-25,half-10)*smoothstep(Math.abs(n.z),.53,.87);
   if(!weight)continue;
   const dx=Math.abs(x)-arch;
   const u=flare*dx*Math.exp(-((dx/84)**2));
   const v=(y-peak)*curve*(y<peak ? .47 : 1);
   const target=new T.Vector3(Math.sign(x)*u+.000088*x,v,side).normalize();
   n.lerp(target.multiplyScalar(sign),weight).applyNormalMatrix(back);
   normal.setElement(i,n.toArray());
  }
 }
}

function tucson(doc,scene){
 const root=doc.getRoot();
 panels(root,'varnish');
 finish(root,'metal',[.243,.28,.318],.32,.6);
 finish(root,'black_plastic',[.016,.021,.029],.48,.15);
 rectangularLights(doc,scene,{material:'glass',center:145,y:11,r:7.6,span:16,min:406});
 splitFinish(doc,scene,'glass',p=>p.x>.309,lampCover(doc),true);
 splitFinish(doc,scene,'glass',p=>p.x<-.35 && p.y<.072,lampCover(doc,true),true);
 finish(root,'glass',[.024,.044,.073],.17,.11,.53);
 finish(root,'front_lamps',[.26,.334,.428],.25,.49);
 finish(root,'chrome',[.335,.369,.415],.28,.69);
 finish(root,'brakelights_red',[.457,.007,.011],.21,.23);
 finish(root,'back_blinkers',[.84,.165,.009],.22,.17);
 finish(root,'rearlights_white',[.456,.534,.633],.24,.32);
}

function forester(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 panels(root,'Body_Color',.84);
 finish(root,'Forester_window_glass',[.02,.043,.067],.17,.12,.57);
 finish(root,'0131_Silver',[.306,.348,.4],.29,.65);
 finish(root,'Chrome_02',[.374,.414,.468],.28,.73);
 rectangularLights(doc,scene,{material:'Translucent_Glass_Gray',center:130,y:-14,r:10,span:21,min:400});
 splitFinish(doc,scene,'Translucent_Glass_Gray',p=>p.x>.36,lampCover(doc),true);
 const lens=panelSurface(doc,scene,'x',-1,['Translucent_Glass_Gray'],424);
 const strip=(height,width)=>[-1,1].map(s=>lens.line([[153*s,height],[172*s,height]],width,1.24));
 add('CarTown_ReversingLamp',strip(11,8),[.457,.524,.62],.33,.22);
 add('CarTown_Indicator',strip(24,8),[.843,.165,.011],.18,.24);
 finish(root,'Taillight_Glass',[.422,.007,.014],.19,.16,.66);
 splitFinish(doc,scene,'Translucent_Glass_Gray',p=>p.x<-.35,lampCover(doc,true),true);
 finish(root,'0020_Red',[.412,.006,.011],.24,.19);
}

function fortuner(doc,scene){
 const root=doc.getRoot(),prefix='2021_Toyota_Fortuner_GV_and_Q_';
 rectangularLights(doc,scene,{material:prefix+'HeadLightsGlass',center:136,y:17,r:4.8,span:8.4,min:398});
 panels(root,prefix+'Pearl_White_Crystal_Shine',.69);
 sideProfile(doc,scene,prefix+'Pearl_White_Crystal_Shine',
  {start:-483,end:446,bottom:-107,belt:56,half:178,peak:0,curve:.0062,arch:294,flare:.0022});
 const handles=doc.createMaterial('CarTown_Handle').setBaseColorFactor([.348,.405,.476,1])
  .setMetallicFactor(.71).setRoughnessFactor(.27);
 splitFinish(doc,scene,prefix+'Pearl_White_Crystal_Shine',p=>Math.abs(p.z)>.17 && (
  (p.x>-.023 && p.x<.028 && p.y>.029 && p.y<.042) ||
  (p.x>-.248 && p.x<-.197 && p.y>.038 && p.y<.05)),handles,true,.0002);
 smoothIslands(root,prefix+'Windows',.78);
 softenPanels(root,prefix+'WindowsTrims',n=>Math.abs(n.z)>.77);
 sideProfile(doc,scene,prefix+'WindowsTrims',
  {start:-433,end:136,bottom:39,belt:157,half:142,peak:15,curve:.0034});
 for(const [name,rgb,rough,metal,alpha] of [
  ['HeadLightsBase',[.033,.044,.061],.31,.46],
  ['HeadLightsGlass',[.103,.156,.217],.17,.16,.56],
  ['DRLs',[.58,.663,.782],.2,.34],
  ['TailightsGlass',[.431,.009,.017],.18,.16,.58],
  ['BrakeLights1',[.514,.006,.015],.21,.26],
  ['Chrome1',[.346,.389,.442],.29,.74],
  ['Windows',[.017,.034,.058],.17,.13,.61],
  ['WindowsTrims',[.012,.018,.027],.42,.23],
 ])finish(root,prefix+name,rgb,rough,metal,alpha);
}

function tiggo(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 panels(root,'Paint',.74);
 sideProfile(doc,scene,'Paint',
  {start:-467,end:424,bottom:-98,belt:58,half:185,peak:-3,curve:.0058,arch:295,flare:.0026});
 const head=panelSurface(doc,scene,'x',1,['Headlight'],398);
 add('CarTown_Daylight',[-1,1].map(s=>head.line([[120*s,22],[143*s,25],[157*s,29]],3.9,1.85)),
  [.584,.71,.83],.38,.2);
 smoothIslands(root,'BlackGlass',.8);
 separateWindows(doc,scene,'BlackGlass',p=>p.y>.029 && p.y<.164 && Math.abs(p.z)<.174,.63,true,.002);
 fitCabin(doc,scene,{dash:195,front:-32,rear:-262,shelf:-416,w:157,y:60,h:105,parcel:19,
  cloth:[.153,.109,.084],seat:[.071,.052,.039]});
 rectangularLights(doc,scene,{material:'Headlight',center:137,y:17,r:6.5,span:14,min:396});
 finish(root,'Headlight',[.071,.101,.142],.22,.52);
 finish(root,'Tail',[.417,.006,.014],.22,.19);
 const rear=panelSurface(doc,scene,'x',-1,['Tail'],420);
 const strip=(h,w)=>[-1,1].map(s=>rear.line([[108*s,h],[163*s,h]],w,1.15));
 add('CarTown_TailRibs',[...strip(53,1.6),...strip(63,1.6)],[.18,.003,.011],.22,.23);
 add('CarTown_Indicator',strip(58,5),[.84,.124,.006],.19,.23);
}

function caprice(doc,scene){
 const root=doc.getRoot();
 // Use the loaded bounds for measurements, before removing the boxes.
 rectangularLights(doc,scene,{material:'Headlight',center:123,y:-53,r:8,span:27,min:442});
 finish(root,'Headlight',[.199,.253,.322],.23,.47);
 for(const name of ['Taill1Mtl','Tailr1Mtl'])finish(root,name,[.454,.007,.013],.22,.18);
 finish(root,'Windows1Mtl',[.022,.043,.069],.17,.14,.56);
 finish(root,'Chrome1Mtl',[.361,.402,.458],.28,.71);
 finish(root,'Turnrf1Mtl',[.858,.165,.009],.22,.19);
 finish(root,'Revr1Mtl',[.471,.54,.612],.23,.31);
 // The black roof box shares a mesh with the cross rails.
 removeComponents(root,'Body_14',p=>p.y>96 || (p.y>89.5 && p.z<1 && p.x> -50),788,{anyVertex:true});
 sideProfile(doc,scene,'Bsecolor',
  {start:-447,end:454,bottom:-102,belt:-18,half:176,peak:-43,curve:.005,arch:310,flare:.0014});
 const luggage=['Boxes1Mtl','RoofRackB21Mtl'];
 removeAccessory(root,n=>luggage.includes(n.getMesh().listPrimitives()[0]?.getMaterial()?.getName()),2);
 for(const m of root.listMaterials())if(luggage.includes(m.getName()) && m.listParents().length===1)m.dispose();
}

// Onix has triangles with reversed winding scattered throughout all eight
// panes. These pieces fill real holes in the main surfaces. Join coincident
// corners, orient faces away from the cabin, then recompute glass normals.
function stitchGlazing(doc,scene,glazing){
 const {center}=detailFrame(doc,scene);
 for(const node of doc.getRoot().listNodes())for(const p of node.getMesh()?.listPrimitives()??[]){
  if(p.getMaterial()!==glazing)continue;
  compactPrimitive(p);
  const local=center.clone().applyMatrix4(new T.Matrix4().fromArray(node.getWorldMatrix()).invert());
  const pos=p.getAttribute('POSITION'),normal=p.getAttribute('NORMAL'),indices=p.getIndices().getArray();
  const vertices=new Map(),points=[],directions=[];
  for(let i=0;i<pos.getCount();i++){
   points.push(new T.Vector3(...pos.getElement(i,[])).sub(local));
   directions.push(new T.Vector3());
  }
  for(let i=0;i<indices.length;i++){
   const key=points[indices[i]].toArray().join(',');
   if(!vertices.has(key))vertices.set(key,indices[i]);
   indices[i]=vertices.get(key);
  }
  for(let i=0;i<indices.length;i+=3){
   const a=indices[i],b=indices[i+1],c=indices[i+2];
   const n=points[b].clone().sub(points[a]).cross(points[c].clone().sub(points[a]));
   if(n.dot(points[a])<0){
    indices[i+1]=c;
    indices[i+2]=b;
    n.negate();
   }
   for(const j of [a,b,c])directions[j].add(n);
  }
  for(const i of vertices.values())normal.setElement(i,directions[i].normalize().toArray());
  compactPrimitive(p);
 }
}

// The Onix hood and roof have the same inconsistent winding as the glass.
// Keep their creases, but fit the reflections on the two broad faces to
// the slope measured along the centre and out towards each gutter.
function onixUpperPanels(doc,scene){
 const {center,unit}=detailFrame(doc,scene),{smoothstep}=T.MathUtils;
 for(const node of doc.getRoot().listNodes())for(const p of node.getMesh()?.listPrimitives()??[]){
  if(p.getMaterial()?.getName()!=='primary')continue;
  const world=new T.Matrix4().fromArray(node.getWorldMatrix());
  const out=new T.Matrix3().getNormalMatrix(world),back=out.clone().invert();
  const pos=p.getAttribute('POSITION'),normal=p.getAttribute('NORMAL');
  for(let i=0;i<pos.getCount();i++){
   const {x,y,z}=new T.Vector3(...pos.getElement(i,[])).applyMatrix4(world).sub(center).divideScalar(unit);
   const n=new T.Vector3(...normal.getElement(i,[])).applyNormalMatrix(out);
   const hood=x>250 && x<485 && y> -28 && y<45,roof=x> -232 && x<120 && y>100;
   if(!hood && !roof)continue;
   const weight=smoothstep(Math.abs(n.y),.56,.86)*(1-smoothstep(Math.abs(z),hood?128:108,hood?169:140));
   if(!weight)continue;
   const slope=hood ? .134+.000009*(x-267)**2:.00131*(x+76);
   const edge=smoothstep(Math.abs(z),hood?86:76,hood?161:139);
   const target=new T.Vector3(slope,1,z*(hood ? .0011:.00022)+Math.sign(z)*edge*.18);
   n.lerp(target.normalize().multiplyScalar(Math.sign(n.y)),weight).applyNormalMatrix(back);
   normal.setElement(i,n.toArray());
  }
 }
}

function onix(doc,scene){
 const root=doc.getRoot();
 // The component named "glass" contains lamps only. The real panes
 // share an opaque material with fascia, mirrors and engine trim.
 const glazing=separateWindows(doc,scene,'onix_90_8.0',p=>p.y>.016 && Math.abs(p.z)<.174 &&
  !(p.x>.1 && p.x<.116 && p.y<.106 && Math.abs(p.z)<.026),.55,true);
 stitchGlazing(doc,scene,glazing);
 splitFinish(doc,scene,'glass',p=>p.x>.34,lampCover(doc),true);
 splitFinish(doc,scene,'glass',p=>p.x<-.35,lampCover(doc,true),true);
 finish(root,'instance_0.0',[.015,.019,.028],.42,.18);
 finish(root,'right_front_light',[.217,.283,.36],.26,.56);
 finish(root,'right_rear_light',[.414,.008,.013],.22,.19);
 panels(root,'primary',.8);
 onixUpperPanels(doc,scene);
 sideProfile(doc,scene,'primary',
  {start:-461,end:426,bottom:-112,belt:26,half:182,peak:-13,curve:.0058,arch:303,flare:.0017});
}

function picasso(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 panels(root,'Default',.74);
 fitCabin(doc,scene,{dash:242,front:-67,rear:-294,shelf:-412,w:181,y:63,h:106,parcel:15,
  cloth:[.104,.147,.192],seat:[.052,.067,.086]});
 sideProfile(doc,scene,'Default',
  {start:-415,end:386,bottom:-143,belt:51,half:211,peak:-16,curve:.0046,arch:331,flare:.0018});
 smoothIslands(root,'glass',.78);
 finish(root,'glass',[.019,.04,.067],.18,.12,.56);
 finish(root,'material',[.467,.589,.707],.16,.18,.33);
 finish(root,'Light',[.858,.18,.009],.23,.21,.63);
 finish(root,'inox',[.329,.378,.428],.3,.69);
 const tail=panelSurface(doc,scene,'x',-1,['HL_rear'],399);
 const strip=(y,w)=>[-1,1].map(s=>tail.line([[146*s,y],[168*s,y]],w,1.24));
 add('CarTown_TailRibs',[...strip(97,2),...strip(127,2),...strip(145,2)],[.193,.006,.014],.26,.25);
 add('CarTown_Indicator',strip(136,10),[.839,.152,.011],.18,.22);
 add('CarTown_ReversingLamp',strip(106,9),[.451,.547,.636],.29,.22);
 splitFinish(doc,scene,'HL_rear',p=>p.x<-.34,lampCover(doc,true),true);
}

function journey(doc,scene){
 const root=doc.getRoot();
 const grille=doc.createMaterial('CarTown_Grille').setBaseColorFactor([.179,.21,.252,1])
  .setRoughnessFactor(.31).setMetallicFactor(.64);
 splitFinish(doc,scene,'ttntraffic_chrome.005',p=>p.x>.45 && Math.abs(p.z)<.108 && p.y>-.066,grille,true);
 panels(root,'ttntraffic_carpaint.002',.8);
 sideProfile(doc,scene,'ttntraffic_carpaint.002',
  {start:-462,end:409,bottom:-103,belt:37,half:182,peak:-10,curve:.0059,arch:303,flare:.0019});
 rectangularLights(doc,scene,{material:'Headlight',center:133,y:-27,r:9.2,span:22,min:411});
 finish(root,'Headlight',[.309,.407,.527],.17,.14,.37);
 finish(root,'ttntraffic_chrome.005',[.339,.378,.418],.29,.71);
 finish(root,'ttntraffic_interior',[.077,.092,.113],.56,.08);
 finish(root,'ttntraffic_windowglass.001',[.021,.041,.065],.16,.12,.51);
 finish(root,'ttntraffic_darkglass',[.017,.031,.052],.19,.11,.63);
 finish(root,'Tail',[.421,.005,.014],.21,.17,.71);
 for(const side of ['L','R'])finish(root,'ttntraffic_signalglassclear_'+side,[.79,.156,.014],.23,.21,.78);
}

function linea(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 panels(root,'cor_carro',.73);
 sideProfile(doc,scene,'cor_carro',
  {start:-431,end:404,bottom:-126,belt:24,half:185,peak:-27,curve:.0065,arch:300,flare:.002});
 finish(root,'Vidros',[.02,.044,.071],.18,.1,.6);
 fitCabin(doc,scene,{dash:221,front:-48,rear:-238,shelf:-354,y:28,w:155,h:97,parcel:20,
  cloth:[.149,.15,.162],seat:[.079,.081,.091]});
 rectangularLights(doc,scene,{material:'Headlight',center:138,y:-19,r:11,span:19,min:403});
 finish(root,'Headlight',[.217,.279,.354],.23,.51);
 finish(root,'Charcoal1',[.019,.026,.034],.4,.3);
 finish(root,'Color_002',[.302,.362,.418],.28,.66);
 finish(root,'material',[.431,.005,.013],.2,.17,.65);
 const rear=panelSurface(doc,scene,'x',-1,['material'],419);
 const strip=(y,w)=>[-1,1].map(s=>rear.line([[100*s,y],[148*s,y]],w,1.3));
 add('CarTown_Indicator',strip(17,8),[.834,.139,.009],.19,.22);
 add('CarTown_ReversingLamp',strip(-6,6),[.452,.546,.657],.33,.24);
 const bumper=doc.createMaterial('CarTown_BumperTrim').setBaseColorFactor([.021,.028,.035,1])
  .setMetallicFactor(.24).setRoughnessFactor(.43);
 splitFinish(doc,scene,'Color_H11',p=>p.x<-.35 && p.y<-.041,bumper,true);
 finish(root,'Color_H11',[.038,.042,.051],.56,.12);
}

function tipo(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 panels(root,'body',.83);
 sideProfile(doc,scene,'body',
  {start:-437,end:426,bottom:-119,belt:39,half:176,peak:-17,curve:.0051,arch:277,flare:.0019});
 finish(root,'front',[.201,.264,.341],.25,.54);
 rectangularLights(doc,scene,{material:'frontlight',center:141,y:-17,r:7.8,span:17,min:418});
 finish(root,'frontlight',[.286,.397,.528],.17,.15,.41);
 finish(root,'chrome',[.313,.352,.397],.29,.67);
 finish(root,'glass',[.021,.042,.067],.18,.13,.54);
 finish(root,'rear',[.432,.006,.018],.24,.23);
 finish(root,'rearligth',[.391,.005,.013],.19,.17,.71);
 const rear=panelSurface(doc,scene,'x',-1,['rearligth'],403);
 const strip=(y,w)=>[-1,1].map(s=>rear.line([[123*s,y],[154*s,y]],w,1.3));
 add('CarTown_ReversingLamp',strip(19,7.5),[.453,.525,.614],.32,.24);
 add('CarTown_TailRibs',[...strip(27,2),...strip(34,2)],[.148,.005,.01],.24,.23);
}
