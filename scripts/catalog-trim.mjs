import * as T from 'three';
import {fitCabin} from './catalog-cabins.mjs';
import {detailFrame} from './catalog-details.mjs';
import {panelSurface,rectangularLights,sideProfile} from './catalog-panels.mjs';
import {finish,lampCover,softenPanels,smoothIslands,splitFinish} from './catalog-surfaces.mjs';

export const trimRepairs={
 CAR323:'Separated HR-V glazing, front lamp covers and full-width rear lights, fitted a cabin and swept twin-finish rims.',
 CAR325:'Restored the Azera radiator, chrome strips and rear light clusters, opened the side glass and fitted ten spokes.',
 CAR326:'Separated the HB20 lenses from the glazing, restored rear reflectors, smoothed both flanks and fitted paired spokes.',
 CAR327:'Fitted J3 headlamp optics, restored rear lighting, body creases and the six-spoke wheels.',
 CAR332:'Darkened the Range Rover Sport vent inserts, detailed the intake slats and tail lenses and fitted split five-spoke wheels.',
 CAR335:'Separated Countryman front and rear lights, refined roof, glazing and grille trim and fitted eight swept spokes.',
 CAR336:'Separated L200 headlamp and tail lamp chambers, restored the window tint and fitted six-lug alloys.',
 CAR338:'Smoothed Sentra door and arch reflections, separated headlamp lenses from windows and fitted five split spokes.',
 CAR346:'Refined the Saveiro headlamp lenses, chrome trim, rear lighting and glazing, retaining its stripes, roll bar and bed cover.',
 CAR348:'Separated S60 headlight lenses, rear lights and glazing, smoothed the doors and fitted five curved spokes.',
 CAR349:'Fitted a V40 cabin, divided the tail lights, detailed the grille and headlights and fitted seven swept spokes.',
};

export function repairTrim(id,doc,scene){
 const builders={CAR323:hrv,CAR325:azera,CAR326:hb20,CAR327:j3,CAR332:sport,CAR335:countryman,
  CAR336:l200,CAR338:sentra,CAR346:saveiro,CAR348:s60,CAR349:v40};
 builders[id](doc,scene);
}

function glazing(root,names,alpha=.56){
 for(const name of names)finish(root,name,[.019,.04,.067],.17,.11,alpha);
}

function lamps(doc,scene,material,center,y,r,span,min){
 rectangularLights(doc,scene,{material,center,y,r,span,min});
}

function flank(doc,scene,name,half,peak,belt,arch,curve=.0055){
 const root=doc.getRoot();
 smoothIslands(root,name,.79);
 softenPanels(root,name,n=>Math.abs(n.z)>.74 || n.y>.78);
 sideProfile(doc,scene,name,{start:-444,end:418,bottom:-118,belt,half,peak,curve,arch,flare:.0018});
}

function rearBands(doc,scene,materials,min,rows){
 const {add}=detailFrame(doc,scene),face=panelSurface(doc,scene,'x',-1,materials,min);
 const finishes={Indicator:[.768,.134,.006],ReversingLamp:[.457,.543,.657],TailRibs:[.184,.006,.014],ReflectorStrip:[.532,.009,.015]};
 for(const [name,start,end,h,width] of rows){
  const bars=[-1,1].map(s=>face.line([[s*start,h],[s*end,h]],width,1.5));
  add('CarTown_'+name,bars,finishes[name],.23,.21);
 }
}

function hrv(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 flank(doc,scene,'White_paint',186,9,63,305);
 // The rear handles sit in the dark quarter trim instead of the painted door.
 const grips=[],pockets=[];
 for(const s of [-1,1]){
  const frame=panelSurface(doc,scene,'z',s,['blackDoff.002','White_paint'],141);
  pockets.push(frame.line([[-294,92],[-293,108]],7,1.15));
  grips.push(frame.line([[-294,93],[-293,106]],3.3,2.8));
 }
 add('CarTown_HandlePocket',pockets,[.009,.014,.02],.13,.48);
 add('CarTown_Handle',grips,[.102,.125,.152],.52,.34);
 for(const name of ['exhaust','exhaust.RS','exhaust.RS.001','Material.001']){
  finish(root,name,[.094,.111,.139],.34,.61);
 }
 finish(root,'plateRS',[.012,.017,.023],.52,.15);
 lamps(doc,scene,'trans',140,14,7,19,386);
 splitFinish(doc,scene,'trans',p=>p.x<-.35,lampCover(doc,true),true);
 finish(root,'trans',[.291,.403,.518],.17,.15,.31).setName('CarTown_ClearLens');
 finish(root,'redLamp',[.43,.005,.014],.22,.17);
 finish(root,'chromeSmoke',[.109,.039,.052],.28,.39);
 finish(root,'material',[.17,.225,.288],.24,.55);
 finish(root,'White_paint.Grille',[.058,.083,.1],.33,.56);
 finish(root,'chrome.001',[.317,.369,.422],.28,.67);
 glazing(root,['window','window.001']);
 fitCabin(doc,scene,{dash:211,front:-52,rear:-241,shelf:-383,w:151,y:65,h:86,parcel:20,
  cloth:[.152,.166,.183],seat:[.061,.069,.077]});
 rearBands(doc,scene,['CarTown_RedLens'],408,[['Indicator',115,150,56,5]]);
}

function azera(doc,scene){
 const root=doc.getRoot();
 glazing(root,['front_doo_1','rear_do38_1','rear_door_1','right_doo_1','tail_wi39','tail_wi39_1',
  'tail_wind','tail_wind_1','rear_wind','windshiel'],.49);
 finish(root,'Shape03',[.009,.015,.022],.37,.33);
 finish(root,'front_bum_2',[.025,.032,.043],.42,.22);
 finish(root,'Object06',[.164,.197,.234],.35,.55);
 finish(root,'exhust',[.077,.091,.111],.4,.55);
 for(const name of ['steering','steering__1','steering__2','Shape04','Shape04_1','Shape04_2']){
  finish(root,name,[.051,.063,.079],.52,.08);
 }
 finish(root,'radiator',[.279,.317,.373],.27,.73);
 finish(root,'radiator__1',[.437,.489,.546],.23,.76);
 for(const name of ['rear_bump_1','front_bum_1'])finish(root,name,[.316,.357,.412],.27,.67);
 finish(root,'head_ligh',[.337,.435,.554],.17,.11,.3);
 finish(root,'head_lig2',[.178,.226,.295],.26,.51);
 finish(root,'lamps_fro',[.356,.424,.51],.23,.49);
 for(const name of ['tail_ligh','trunk_1'])finish(root,name,[.423,.006,.014],.21,.21);
 finish(root,'trunk_2',[.308,.003,.008],.24,.19);
 rearBands(doc,scene,['tail_ligh','trunk_1'],393,[
  ['ReversingLamp',87,110,19,8],['Indicator',136,162,24,8],['TailRibs',84,115,32,1.8]]);
}

function hb20(doc,scene){
 const root=doc.getRoot(),prefix='00_-_HB20_-_2015_-_';
 const paint=prefix+'Pintura',glass=prefix+'Vidros';
 flank(doc,scene,paint,196,-7,44,342);
 lamps(doc,scene,glass,148,-19,10,17,361);
 splitFinish(doc,scene,glass,p=>p.x>.32,lampCover(doc),true);
 glazing(root,[glass],.58);
 finish(root,prefix+'Vidros_Vermelhos',[.438,.006,.016],.2,.19,.78);
 finish(root,prefix+'Vidro_Laranja',[.839,.165,.011],.22,.17,.68);
 finish(root,prefix+'Cromado',[.353,.389,.442],.27,.72);
 rearBands(doc,scene,[prefix+'Vidros_Vermelhos'],385,[['ReflectorStrip',119,154,-71,3.4]]);
}

function j3(doc,scene){
 const root=doc.getRoot();
 flank(doc,scene,'Color_A06',206,-12,43,329);
 const {add}=detailFrame(doc,scene),gaps=[];
 for(const s of [-1,1]){
  const door=panelSurface(doc,scene,'z',s,['Color_A06'],182);
  gaps.push(door.line([[-299,57],[-286,9],[-234,-45],[-211,-95],[-204,-103],
   [177,-103],[185,-94],[192,-42],[190,46]],1.86,1.04),
   door.line([[-70,56],[-70,0],[-65,-103]],1.86,1.04));
 }
 add('CarTown_DoorGap',gaps,[.017,.021,.029],.15,.49);
 finish(root,'M_0136_Charcoal',[.044,.05,.06],.34,.35);
 lamps(doc,scene,'Translucent_Glass_Gray',147,-17,8.3,13,386);
 finish(root,'Translucent_Glass_Gray',[.428,.527,.644],.17,.13,.4);
 finish(root,'Metal_Corrogated_Shiny_2',[.257,.316,.393],.23,.52);
 splitFinish(doc,scene,'Translucent_Glass_Gray_1',p=>p.x<-.383 && p.y<.089,lampCover(doc,true),true);
 glazing(root,['Translucent_Glass_Gray_1'],.54);
 finish(root,'Color_A11',[.418,.006,.013],.21,.17,.79);
 finish(root,'Color_A11_1',[.376,.005,.011],.22,.2);
 rearBands(doc,scene,['Color_A11','Color_A11_1','CarTown_RedLens'],384,[['Indicator',156,173,50,6],['ReversingLamp',158,170,27,6]]);
}

function sport(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 flank(doc,scene,'carPaint',182,4,50,315);
 splitFinish(doc,scene,'glass_N',p=>p.x>.338 && p.y<.05,lampCover(doc),true);
 finish(root,'rM_LightGlassNormal_Red_Low1',[.478,.007,.012],.22,.16,.75);
 finish(root,'rM_LightGlassNormal_Orange_Low1',[.79,.136,.009],.23,.21,.64);
 finish(root,'rM_GrilleA_Max1',[.008,.012,.019],.41,.24);
 const face=panelSurface(doc,scene,'x',1,['rM_GrilleA_Max1'],426),slats=[],edges=[];
 for(const s of [-1,1]){
  for(const y of [-92,-86,-80,-74,-68])slats.push(face.line([[146*s,y],[166*s,y]],2.4,2.1));
  edges.push(face.line([[146*s,-94],[146*s,-66],[166*s,-66]],2,1.7));
 }
 add('CarTown_Intake',slats,[.074,.092,.118],.51,.31);
 add('CarTown_IntakeRim',edges,[.246,.274,.32],.64,.27);
}

function countryman(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 lamps(doc,scene,'glass',155,12,13,20,386);
 splitFinish(doc,scene,'glass',p=>p.x>.34,lampCover(doc),true);
 splitFinish(doc,scene,'glass',p=>p.x<-.4 && p.y<.071,lampCover(doc,true),true);
 rearBands(doc,scene,['CarTown_RedLens'],417,[
  ['Indicator',148,169,44,7],['ReversingLamp',148,169,12,7],['TailRibs',148,169,31,1.8]]);
 for(const name of ['mirror_left','mirror_right'])finish(root,name,[.34,.396,.488],.21,.72);
 const gaps=[];
 for(const s of [-1,1]){
  const door=panelSurface(doc,scene,'z',s,['varnish'],167);
  gaps.push(door.line([[-268,59],[-253,14],[-197,-35],[-181,-81],[165,-81],[178,-69],[180,48]],1.8,1.1),
   door.line([[-60,58],[-60,-81]],1.8,1));
 }
 add('CarTown_DoorGap',gaps,[.012,.017,.024],.19,.44);
 glazing(root,['glass']);
 finish(root,'chrome',[.341,.384,.434],.26,.72);
 finish(root,'brakelights_red',[.423,.006,.013],.22,.17);
 finish(root,'front_lamps',[.192,.252,.318],.23,.56);
 finish(root,'black_plastic',[.016,.02,.028],.37,.26);
 softenPanels(root,'black_plastic',n=>n.y>.79);
 const face=panelSurface(doc,scene,'x',1,['black_plastic'],434),bars=[];
 for(const y of [-34,-25,-16,-7,2])bars.push(face.line([[-79,y],[79,y]],2.9,1.68));
 add('CarTown_Grille',bars,[.148,.181,.216],.58,.34);
 const lower=[];
 for(let z=-48;z<=48;z+=12)lower.push(face.line([[z,-68],[z,-58]],1.8,1.25));
 add('CarTown_Intake',lower,[.054,.068,.083],.45,.35);
}

function l200(doc,scene){
 const root=doc.getRoot();
 // The rear cross tube sat below the bumper without its chassis mounts.
 const {add}=detailFrame(doc,scene);
 const brackets=[-1,1].map(s=>new T.BoxGeometry(11,21,8).translate(-452,-82,s*127));
 add('CarTown_BumperMount',brackets,[.034,.04,.051],.34,.53);
 finish(root,'Dessous',[.012,.016,.023],.64,.12);
 finish(root,'Mecanique',[.041,.049,.061],.49,.4);
 finish(root,'Plastique_noir',[.019,.026,.038],.48,.19);
 finish(root,'Body_gris',[.019,.029,.039],.48,.19);
 smoothIslands(root,'Body_gris',.68);
 flank(doc,scene,'Body',174,-4,40,284);
 glazing(root,['Vitre']);
 lamps(doc,scene,'Phare_vitre',123,-19,9.5,19,391);
 finish(root,'Phare_vitre',[.344,.438,.55],.18,.14,.33);
 finish(root,'Phare',[.184,.241,.309],.24,.54);
 finish(root,'Chrome',[.344,.392,.446],.29,.7);
 finish(root,'Phare_orange',[.871,.167,.012],.22,.16,.77);
 finish(root,'Feux_rouge',[.447,.009,.016],.2,.16,.71).setBaseColorTexture(null);
 finish(root,'Feux_chrome',[.271,.079,.103],.28,.46);
 rearBands(doc,scene,['Feux_rouge'],393,[
  ['Indicator',147,161,17,8],['ReversingLamp',147,161,-3,7],['TailRibs',147,162,6,1.8]]);
}

function sentra(doc,scene){
 const root=doc.getRoot(),glass='wire_006134006_10';
 flank(doc,scene,'wire_008008136_3',179,-13,42,306);
 lamps(doc,scene,glass,133,-16,9,16,378);
 splitFinish(doc,scene,glass,p=>p.x>.35,lampCover(doc),true);
 glazing(root,[glass],.51);
 finish(root,'wire_028089177_14',[.439,.008,.018],.21,.15,.76);
 finish(root,'wire_008008136_2',[.326,.372,.432],.29,.71);
 finish(root,'wire_143224087_2',[.018,.022,.029],.48,.16);
}

function saveiro(doc,scene){
 const root=doc.getRoot();
 glazing(root,['Color_A03'],.53);
 finish(root,'Matte__FFFFF',[.337,.378,.428],.26,.72);
 finish(root,'Matte__FF9B9',[.214,.283,.344],.25,.54);
 finish(root,'vehiclelight',[.301,.393,.515],.19,.16,.41);
 finish(root,'Matte__FF5E0',[.462,.005,.011],.22,.19);
 finish(root,'Matte__FF800',[.473,.008,.018],.19,.14,.68);
 finish(root,'vehiclelight.000',[.816,.148,.006],.22,.18);
 finish(root,'Matte__FFC0C',[.437,.501,.556],.21,.76);
 rearBands(doc,scene,['Matte__FF800','Matte__FF5E0','material'],418,[
  ['Indicator',143,162,31,8],['ReversingLamp',143,162,13,8],['TailRibs',145,163,22,2]]);
}

function grille(doc,scene,x,y,w,h){
 const {add}=detailFrame(doc,scene);
 const part=(width,height,depth,offset)=>new T.BoxGeometry(depth,height,width).translate(x+offset,y,0);
 add('CarTown_Grille',[part(w,h,3,0)],[.009,.014,.021],.26,.42);
 const bars=[];
 for(let z=-w/2+5;z<w/2-2;z+=8)bars.push(part(1.8,h-1,2,1.82).translate(0,0,z));
 add('CarTown_Fins',bars,[.118,.144,.175],.57,.31);
 const edge=[part(w+2,2.7,3,2).translate(0,-h/2,0),part(w+2,2.7,3,2).translate(0,h/2,0)];
 for(const s of [-1,1])edge.push(part(2.7,h+2,3,2).translate(0,0,s*w/2));
 // Keep the diagonal strip clear of the vertical bars.
 edge.push(new T.BoxGeometry(2,3,Math.hypot(w,h)).rotateX(-Math.atan2(h,w)).translate(x+3.7,y,0));
 add('CarTown_GrilleRim',edge,[.342,.389,.444],.72,.25);
}

function s60(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 const face=panelSurface(doc,scene,'x',1,['plasticext'],475),fins=[];
 for(const s of [-1,1])for(let z=15;z<51;z+=6)fins.push(face.line([[s*z,-34],[s*z,-15]],1.6,1.26));
 add('CarTown_Fins',fins,[.13,.162,.211],.55,.3);
 flank(doc,scene,'body',178,-5,44,299);
 finish(root,'mirrir',[.274,.323,.381],.21,.73).setBaseColorTexture(null);
 glazing(root,['window'],.49);
 glazing(root,['windows_int'],.15);
 splitFinish(doc,scene,'black_glass',p=>p.x>.39,lampCover(doc),true);
 glazing(root,['black_glass'],.35);
 lamps(doc,scene,'lglass',129,-16,7.5,18,410);
 finish(root,'lglass',[.291,.398,.515],.17,.13,.35);
 finish(root,'hlight',[.246,.319,.393],.23,.57);
 finish(root,'chrome',[.341,.386,.44],.28,.7);
 rearBands(doc,scene,['TLIGHT'],411,[
  ['ReversingLamp',124,146,18,8],['Indicator',125,149,31,8],['TailRibs',124,159,5,2]]);
}

function v40(doc,scene){
 const root=doc.getRoot(),glass='Translucent_Glass_Gray';
 flank(doc,scene,'DimGray',178,-16,34,298);
 const {add}=detailFrame(doc,scene),gaps=[],handles=[];
 // Both sides use the same recess but the two sets of handles were
 // exported with different materials. Use the recesses as the grip base.
 for(const s of [-1,1]){
  const panel=panelSurface(doc,scene,'z',s,['DimGray'],155);
  const grip=panelSurface(doc,scene,'z',s,['Color_008','Charcoal','DimGray'],165);
  gaps.push(panel.line([[-247,34],[-243,-9],[-214,-36],[-195,-90],[177,-90],[184,-70],[185,31]],1.65,1.02),
   panel.line([[-60,38],[-58,-30],[-55,-90]],1.65,1.1));
  for(const [x,y] of [[-222,22],[-21,18]])handles.push(grip.block(x,y,31,4.6,5,1.4,1.5));
 }
 add('CarTown_DoorGap',gaps,[.017,.024,.033],.17,.48);
 add('CarTown_Handle',handles,[.191,.232,.283],.57,.25);
 finish(root,'Color_008',[.023,.03,.038],.42,.19);
 finish(root,'Charcoal',[.023,.03,.038],.42,.19);
 finish(root,'Burnt_Umber_1',[.055,.069,.088],.38,.51);
 lamps(doc,scene,glass,121,-19,8.8,20,424);
 splitFinish(doc,scene,glass,p=>p.x>.409,lampCover(doc),true);
 glazing(root,[glass],.57);
 fitCabin(doc,scene,{dash:208,front:-63,rear:-278,shelf:-429,w:145,y:42,h:86,
  parcel:16,cloth:[.142,.156,.169],seat:[.059,.068,.077]});
 finish(root,'Color_A01',[.419,.005,.014],.22,.18);
 finish(root,'Color_003',[.331,.402,.489],.23,.4);
 finish(root,'Color_B01',[.763,.147,.008],.24,.18);
 rearBands(doc,scene,['Color_A01','Color_003'],423,[
  ['ReversingLamp',99,122,26,9],['Indicator',128,158,26,9],['TailRibs',94,155,14,2]]);
 grille(doc,scene,481,-17,121,24);
}
