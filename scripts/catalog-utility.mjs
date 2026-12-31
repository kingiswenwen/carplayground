import * as T from 'three';
import {detailFrame} from './catalog-details.mjs';
import {cargoDoors,panelSurface} from './catalog-panels.mjs';
import {finish,softenPanels,lampCover,splitFinish} from './catalog-surfaces.mjs';

export const utilityRepairs={
 CAR225:'Fitted vented steel rims, projected the sliding and split cargo door seams and hinges onto the Ducato and separated front and rear lamp lenses.',
 CAR231:'Matched the Express rear roof cap to the body, fitted six-spoke wheels and rebuilt the door seams, hinges and light covers.',
 CAR257:'Added paired Sprinter cargo doors, a sliding door outline and glazing divider. Restored the headlight housings and fitted vented wheels.',
 CAR245:'Fitted dual rear tires, eight-spoke heavy-duty rims, an inset slatted grille and tailgate seams to the Ram. Separated the headlight lenses.',
 CAR264:'Separated Duster light covers, grille, rails and sills, softened the side reflections and fitted twin-spoke wheels.',
 CAR277:'Fitted six twin spokes, added grille vanes and a tailgate seam to the Frontier and separated the glazing from the lamps.',
 CAR329:'Recessed the Liberty headlamps into reflector rings, restored the satin grille and glazing, and fitted dark five-spoke wheels.',
 CAR331:'Separated the Defender tail and turn lamps, framed the side windows and doors, reduced windshield glare and fitted five-vent pressed steel rims.',
 CAR337:'Added curved turn and reversing strips to the Pajero rear lamps, separated the headlight lenses and fitted six-spoke wheels.',
 CAR310:'Exposed the Damas headlight reflectors behind separate clear lenses, framed the sliding doors and rear hatch and fitted small steel wheels.',
};

function slidingDoors(doc,scene,id){
 const {add}=detailFrame(doc,scene),gaps=[],tracks=[];
 if(id==='CAR225'){
  // Only the passenger side has the extra door handle and runner.
  const panel=panelSurface(doc,scene,'z',1,['varnish','black_plastic'],178);
  gaps.push(panel.line([[-196,-96],[-196,160],[-191,168],[58,168],[63,162],
   [63,46],[72,-96],[-196,-96]],1.95));
  add('CarTown_SlidingDoor',gaps,[.033,.021,.024],.06,.53);
  return;
 }
 const sprinter=id==='CAR257';
 for(const side of sprinter?[1]:[-1,1]){
  const paint=sprinter?['Color_A01_1','Color_A13','Translucent_Glass_Gray_1','Color_A10']:['material_3','material_5'];
  const body=panelSurface(doc,scene,'z',side,paint,sprinter?126:145);
  const left=sprinter?-178:-197,right=sprinter?89:81;
  const top=sprinter?162:210,bottom=sprinter?-81:-105;
  gaps.push(body.line([[left,bottom],[left,top-13],[left+4,top-4],[left+13,top],
   [right-8,top],[right,top-8],[right,bottom],[left,bottom]]));
  if(!sprinter)tracks.push(body.line([[-165,46],[52,46]],3.4));
 }
 add('CarTown_SlidingDoor',gaps,[.019,.026,.034],.16,.54);
 if(!sprinter){
  const hatch=panelSurface(doc,scene,'x',-1,['material_3'],411);
  add('CarTown_Hatch',[hatch.line([[-176,43],[-176,67],[-165,123],[-149,177],
   [-135,213],[-124,225],[-108,233],[-70,237],[0,239],[70,237],[108,233],[124,225],[135,213],
   [149,177],[165,123],[176,67],[176,43],[151,26],[151,-113],[-151,-113],[-151,26],[-176,43]],2.05,.86)],[.011,.024,.031],.24,.49);
 }
 if(tracks.length)add('CarTown_Seal',tracks,[.049,.058,.074],.25,.39);
}

// Separate the two side doors and the sliding rear quarter windows.
// The sill is wider than the glazing and the rear edge follows the arch.
function defenderDoors(doc,scene){
 const {add}=detailFrame(doc,scene),jambs=[],seals=[];
 for(const s of [-1,1]){
  const body=panelSurface(doc,scene,'z',s,['Material.005','glass','matteblack'],159);
  jambs.push(body.line([[-176,129],[-176,-42],[-145,-63],[-126,-128],[207,-128],[213,-119],[213,18]],2.1,.96),
   body.line([[19,129],[19,-128]],2.2,.91));
  for(const path of [
   [[-390,43],[-390,111],[-385,119],[-216,119],[-209,116],[-209,37],[-216,35],[-385,35],[-390,43]],
   [[-155,35],[-155,119],[2,119],[8,116],[8,37],[2,35],[-155,35]],
   [[32,35],[32,119],[165,119],[203,35],[32,35]],
  ])seals.push(body.line(path,3.4,.93));
  seals.push(body.line([[-300,34],[-300,121]],4.7,1.24));
 }
 add('CarTown_DoorGap',jambs,[.009,.018,.022],.12,.55);
 add('CarTown_Seal',seals,[.013,.019,.025],.19,.42);
}

// Follow the curvature of the front mask, keeping each slat recessed
// behind the central badge and the surround.
function ramGrille(doc,scene){
 const {add}=detailFrame(doc,scene),slats=[];
 for(const height of [-27,-22,-17,0,5,10,15,20]){
  const bar=new T.BoxGeometry(2.7,1.42,182,1,1,14),pos=bar.getAttribute('position');
  for(let i=0;i<pos.count;i++){
   const z=pos.getZ(i);
   pos.setX(i,pos.getX(i)+484.1+.065*(height+9)-.00119*z*z);
  }
  bar.computeVertexNormals();
  slats.push(bar.translate(0,height,0));
 }
 add('CarTown_Grille',slats,[.144,.173,.211],.64,.35);
}

function frontierGrille(doc,scene){
 const {add}=detailFrame(doc,scene),blades=[];
 for(const side of [-1,1])for(const z of [22,30,38,46,54]){
  blades.push(new T.BoxGeometry(4,18,2.6).translate(463-.0008*z*z,9,side*z));
 }
 add('CarTown_Grille',blades,[.149,.172,.204],.64,.3);
}

function fitTailgate(doc,scene,ram){
 const {add}=detailFrame(doc,scene);
 const box=panelSurface(doc,scene,'x',-1,ram?['1___Default','2___Default','6___Default','e3964ed5_dds01']:['Navara','mat145','material','Black'],420);
 const w=ram?123:124,top=ram?59:54,bottom=ram?-26:-5;
 const seam=box.line([[-w,top],[-w,bottom+5],[-w+5,bottom],[w-5,bottom],[w,bottom+5],[w,top]],2.75,.94);
 add('CarTown_Tailgate',[seam],[.014,.018,.024],.19,.46);
}

// The Pajero export has one flat, emissive lens across each entire lamp.
// Apply the two bands on its curved surface, wrapping around the corners.
function pajeroLamps(doc,scene){
 const {add}=detailFrame(doc,scene),turn=[],clear=[],ribs=[];
 const lens=panelSurface(doc,scene,'x',-1,['Material.014'],330);
 for(const s of [-1,1]){
  const band=(y,h)=>lens.line([[162*s,y],[201*s,y]],h,1.45);
  turn.push(band(29,15));
  clear.push(band(-13,10));
  for(const y of [-22,-5,4,13,19,39])ribs.push(band(y,1.4));
 }
 add('CarTown_Indicator',turn,[.86,.172,.009],.21,.24);
 add('CarTown_ReversingLamp',clear,[.54,.628,.734],.39,.23);
 add('CarTown_LensRibs',ribs,[.135,.009,.016],.37,.21);
}

// Round headlights and narrow reflector rings behind the Liberty grille
// guard. The round fog lights keep their original position in the bumper.
function libertyLights(doc,scene){
 const {add}=detailFrame(doc,scene),lamps=[],trim=[],projectors=[],inserts=[];
 for(const s of [-1,1]){
  const x=445,y=1,z=133*s;
  lamps.push(new T.SphereGeometry(20.1,24,12).scale(.29,1,1).translate(x,y,z));
  trim.push(new T.TorusGeometry(21.5,2,6,32).rotateY(Math.PI/2).translate(x,y,z));
  for(const [cx,cy,cz,r] of [[450.4,y,z,9.7],[474,-36,112.5*s,8.3]]){
   trim.push(new T.TorusGeometry(r,1.45,6,24).rotateY(Math.PI/2).translate(cx,cy,cz));
   inserts.push(new T.SphereGeometry(r,20,8).scale(.22,1,1).translate(cx,cy,cz));
   projectors.push(new T.SphereGeometry(r*.58,20,8).scale(.39,1,1).translate(cx+1.4,cy,cz));
  }
 }
 add('CarTown_Reflector',lamps,[.376,.47,.56],.49,.19);
 add('CarTown_Projector',projectors,[.23,.337,.45],.37,.11);
 add('CarTown_HeadlightSocket',inserts,[.03,.054,.084],.35,.28);
 add('CarTown_HeadlightRim',trim,[.195,.23,.28],.67,.26);
}

export function repairUtility(id,doc,scene){
 const root=doc.getRoot();
 switch(id){
  case 'CAR245':
   ramGrille(doc,scene);
   fitTailgate(doc,scene,true);
   splitFinish(doc,scene,'5___Default',p=>p.x>.39,lampCover(doc),true);
   finish(root,'1___Default0',[.179,.204,.238],.31,.69);
   finish(root,'8___Default',[.012,.016,.022],.55,.16);
   break;
  case 'CAR264':
   splitFinish(doc,scene,'glass',p=>p.x< -.41 && Math.abs(p.z)>.134,lampCover(doc,true),true);
   splitFinish(doc,scene,'glass',p=>p.x>.4,lampCover(doc),true);
   splitFinish(doc,scene,'metal',p=>p.x>.44 && p.y> -.01,doc.createMaterial('CarTown_Grille')
    .setBaseColorFactor([.334,.37,.411,1]).setMetallicFactor(.64).setRoughnessFactor(.29),true);
   finish(root,'metal',[.137,.161,.19],.36,.59);
   finish(root,'black_plastic',[.027,.034,.042],.49,.16);
   finish(root,'brakelights_red',[.47,.005,.014],.23,.13);
   splitFinish(doc,scene,'chrome',p=>p.x>.42 && Math.abs(p.z)>.091,doc.createMaterial('CarTown_Reflector')
    .setBaseColorFactor([.135,.162,.197,1]).setRoughnessFactor(.28).setMetallicFactor(.51),true);
   finish(root,'front_lamps',[.32,.43,.56],.2,.52);
   softenPanels(root,'varnish',n=>Math.abs(n.z)>.91);
   break;
  case 'CAR277':
   fitTailgate(doc,scene,false);
   frontierGrille(doc,scene);
   splitFinish(doc,scene,'Glass1',p=>p.x>.44,lampCover(doc),true);
   finish(root,'Glass1',[.018,.037,.055],.16,.12,.62);
   finish(root,'Glass2',[.33,.46,.61],.18,.13,.26);
   finish(root,'Glass3',[.54,.21,.03],.22,.12,.56);
   finish(root,'mat29',[.017,.023,.032],.41,.35);
   finish(root,'material',[.211,.24,.274],.36,.61);
   for(const name of ['mat77','mat78'])finish(root,name,[.135,.154,.175],.36,.62);
   for(const name of ['mat41','mat42','mat137'])finish(root,name,[.023,.029,.036],.62,.08);
   finish(root,'mat71',[.47,.006,.011],.23,.17);
   finish(root,'mat72',[.45,.524,.631],.21,.4);
   softenPanels(root,'Navara',n=>Math.abs(n.z)>.9);
   break;
  case 'CAR329':
   libertyLights(doc,scene);
   for(const name of ['Material_57','Material_57_0']){
    finish(root,name,[.18,.223,.259],.26,.57).setEmissiveFactor([0,0,0]);
   }
   finish(root,'04_-_Default',[.203,.227,.255],.32,.63);
   finish(root,'13_-_Default',[.018,.024,.03],.39,.34);
   finish(root,'10_-_Default',[.025,.045,.072],.17,.12,.76);
   finish(root,'11_-_Default',[.025,.045,.072],.17,.12,.76);
   finish(root,'08_-_Default',[.027,.032,.043],.47,.23);
   finish(root,'09_-_Default',[.255,.34,.438],.16,.21,.32);
   finish(root,'02_-_Default',[.47,.006,.012],.21,.21).setEmissiveFactor([0,0,0]);
   break;
  case 'CAR331': {
   defenderDoors(doc,scene);
   const red=lampCover(doc,true);
   const amber=doc.createMaterial('CarTown_Indicator').setBaseColorFactor([.84,.164,.007,1])
    .setRoughnessFactor(.22).setMetallicFactor(.24);
   splitFinish(doc,scene,'Material.006',p=>p.x< -.425 && p.y< -.056,red,true);
   splitFinish(doc,scene,'Material.006',p=>p.x< -.425 && p.y<.01,amber,true);
   finish(root,'Material.006',[.5,.59,.7],.2,.35,.77).setEmissiveFactor([0,0,0]);
   finish(root,'Material.007',[.69,.139,.006],.23,.23).setEmissiveFactor([.07,.016,0]);
   finish(root,'glass',[.022,.043,.069],.18,.09,.69).setExtension('KHR_materials_transmission',null);
   finish(root,'black_chrome',[.02,.026,.032],.38,.56);
   finish(root,'matteblack',[.025,.031,.038],.48,.14);
   finish(root,'Material.008',[.14,.166,.193],.33,.57);
   break;
  }
  case 'CAR337':
   pajeroLamps(doc,scene);
   finish(root,'Material.014',[.43,.005,.011],.22,.16).setEmissiveFactor([0,0,0]);
   splitFinish(doc,scene,'Basic_Glass',p=>p.x>.39,lampCover(doc),true);
   finish(root,'Basic_Glass.001',[.023,.046,.072],.19,.1,.62);
   finish(root,'Material.001',[.137,.162,.19],.37,.51);
   finish(root,'Material.015',[.1,.143,.181],.31,.54);
   finish(root,'Material.016',[.48,.58,.686],.24,.6);
   softenPanels(root,'Material',n=>Math.abs(n.z)>.9);
   break;
  case 'CAR225':
   slidingDoors(doc,scene,id);
   cargoDoors(doc,scene,{paint:'varnish',half:160,bottom:-99,top:189,hinges:[-69,129]});
   splitFinish(doc,scene,'glass',p=>p.x< -.45,lampCover(doc,true),true);
   splitFinish(doc,scene,'glass',p=>p.x>.35 && p.y<.03,lampCover(doc),true);
   finish(root,'brakelights_red',[.48,.006,.012],.2,.16);
   finish(root,'front_lamps',[.52,.65,.74],.24,.41);
   finish(root,'metal',[.18,.206,.244],.32,.69);
   break;
  case 'CAR231':
   splitFinish(doc,scene,'CGphong6SG1',p=>p.x< -.41 && p.y>.103,
    root.listMaterials().find(m=>m.getName()==='CGphong5SG1'),true);
   cargoDoors(doc,scene,{paint:'CGphong5SG1',half:126,bottom:-78,top:148,hinges:[-52,111]});
   splitFinish(doc,scene,'CGphong1SG1',p=>p.x>.42,lampCover(doc),true);
   finish(root,'CGphong8SG1',[.54,.006,.012],.2,.16,.73);
   finish(root,'orange_glass',[.7,.158,.008],.23,.13,.66);
   finish(root,'CGphong4SG1',[.041,.05,.069],.4,.37);
   break;
  case 'CAR257':
   cargoDoors(doc,scene,{paint:'Color_A01_1',half:136,bottom:-117,top:164,hinges:[-99,104],
    glass:['Translucent_Glass_Gray_1','Color_A10','FrontColor']});
   slidingDoors(doc,scene,id);
   splitFinish(doc,scene,'Translucent_Glass_Gray',p=>p.x>.39,lampCover(doc),true);
   finish(root,'Color_007',[.045,.059,.074],.26,.53).setEmissiveFactor([0,0,0]);
   finish(root,'Color_000',[.53,.6,.66],.24,.59);
   finish(root,'Translucent_Glass_Gray_2',[.56,.01,.015],.23,.19,.69);
   finish(root,'Translucent_Glass_Gray_1',[.025,.044,.07],.17,.16);
   finish(root,'Color_A23',[.4,.006,.015],.25,.24);
   break;
  case 'CAR310':
   slidingDoors(doc,scene,id);
   splitFinish(doc,scene,'material_5',p=>p.x>.43 && p.y<.01,lampCover(doc),true);
   finish(root,'material_13',[.264,.335,.405],.24,.58).setEmissiveFactor([.015,.019,.023]);
   finish(root,'material_8',[.106,.127,.155],.32,.48);
   finish(root,'material_5',[.018,.044,.069],.19,.15);
   finish(root,'material_2',[.48,.012,.009],.24,.21);
   break;
 }
}
