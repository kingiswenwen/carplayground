import * as T from 'three';
import {detailFrame} from './catalog-details.mjs';
import {panelSurface,sideProfile} from './catalog-panels.mjs';
import {finish,separateWindows,smoothIslands,softenPanels} from './catalog-surfaces.mjs';

export const coachworkRepairs={
 CAR308:'Traced the Malibu coupe doors, refined the chrome grille and glazing, and detailed the four headlamps.',
 CAR322:'Detailed the Fordor radiator, round headlights, door reveals and external hinge pins.',
 CAR334:'Separated the Mark V windows from its corner lenses, restored red rear lamps and fitted lens ribs.',
 CAR347:'Detailed the PV654 radiator, headlamps and door hinges and softened the fender reflections.',
};

export function repairCoachwork(id,doc,scene){
 const builders={CAR308:malibu,CAR322:fordor,CAR334:markV,CAR347:pv654};
 builders[id](doc,scene);
}

// Coordinates follow the circular openings in each source. The fluting
// ends inside the bezel, leaving the original lens visible between ribs.
function roundLights(doc,scene,centers,y,x,r){
 const {add}=detailFrame(doc,scene),rims=[],lenses=[],bulbs=[];
 for(const z of centers){
  rims.push(new T.TorusGeometry(r,r*.072,7,36).rotateY(Math.PI/2).translate(x,y,z));
  bulbs.push(new T.SphereGeometry(r*.26,16,8).scale(.49,1,1).translate(x-.3,y,z));
  for(let j=-4;j<=4;j++){
   const d=j*r*.19,h=2*Math.sqrt((r*.91)**2-d*d);
   lenses.push(new T.BoxGeometry(.64,h,.78).translate(x+.25,y,z+d));
  }
 }
 add('CarTown_Bezel',rims,[.396,.44,.49],.74,.25);
 add('CarTown_Fluting',lenses,[.312,.372,.456],.37,.25);
 add('CarTown_Bulb',bulbs,[.69,.644,.495],.44,.23);
}

function radiator(doc,scene,x,bottom,top,w){
 const {add}=detailFrame(doc,scene),fins=[],frame=[];
 const h=top-bottom,y=(bottom+top)/2;
 for(let z=4-w;z<w-2;z+=5)fins.push(new T.BoxGeometry(2,h,1.32).translate(x,y,z));
 for(const s of [-1,1]){
  frame.push(new T.BoxGeometry(3,h+3,3.4).translate(x+1,y,s*w));
  frame.push(new T.BoxGeometry(3,3,2*w).translate(x+1,y+s*h/2,0));
 }
 add('CarTown_Radiator',fins,[.079,.091,.107],.51,.36);
 add('CarTown_Surround',frame,[.293,.341,.386],.69,.31);
}

// Both saloons have opposing doors meeting between the two handles.
// Place the hinges at the outboard edges of the door pair.
function coachDoors(doc,scene,paint,rear,post,front,bottom,top){
 const {add}=detailFrame(doc,scene),seams=[],plates=[],pins=[];
 for(const s of [-1,1]){
  const side=panelSurface(doc,scene,'z',s,[paint],115);
  seams.push(side.line([[rear,top],[rear,bottom+7],[rear+7,bottom],[front-5,bottom],
   [front,bottom+6],[front,top]],2.45,1.35),side.line([[post,bottom],[post,top]],2.7,1.5));
  for(const x of [rear,front])for(const y of [bottom+23,top-27]){
   plates.push(side.block(x,y,19,10,5,2));
   pins.push(new T.CylinderGeometry(2.8,2.5,14,12).translate(...side.point(x,y,5)));
  }
 }
 add('CarTown_DoorGap',seams,[.012,.009,.008],.18,.54);
 add('CarTown_Hinge',plates,[.106,.055,.031],.52,.38);
 add('CarTown_HingePin',pins,[.34,.285,.212],.69,.26);
}

function fordor(doc,scene){
 const root=doc.getRoot();
 smoothIslands(root,'body_1',.81);
 finish(root,'glass',[.022,.043,.066],.19,.1,.39);
 finish(root,'Headlight_glass',[.286,.348,.431],.21,.17,.52);
 finish(root,'tail_light',[.573,.006,.013],.22,.14);
 roundLights(doc,scene,[-98,99],-26,414,29);
 radiator(doc,scene,397,-96,28,65);
 coachDoors(doc,scene,'body_1',-246,-55,125,-38,81);
}

function pv654(doc,scene){
 const root=doc.getRoot();
 smoothIslands(root,'paint_2',.81);
 smoothIslands(root,'paint_main',.76);
 softenPanels(root,'paint_main',n=>Math.abs(n.y)>.72);
 finish(root,'glass',[.02,.042,.073],.18,.13,.48);
 finish(root,'light',[.368,.438,.537],.18,.16,.46);
 roundLights(doc,scene,[-85,83],0,403,25);
 radiator(doc,scene,385,-83,44,50);
 coachDoors(doc,scene,'paint_2',-243,-68,90,-63,64);
}

function malibu(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene),gaps=[],slats=[];
 smoothIslands(root,'Car_Paint',.83);
 sideProfile(doc,scene,'Car_Paint',{start:-444,end:438,bottom:-90,belt:24,half:185,peak:-17,curve:.006});
 finish(root,'Window_Glass_Clear',[.019,.04,.068],.17,.12,.48);
 finish(root,'Chrome',[.328,.382,.449],.27,.69);
 finish(root,'Chrome_Darker',[.035,.042,.052],.4,.36);
 finish(root,'Glass_Red_Distorted',[.524,.008,.014],.21,.19);
 finish(root,'Headlights',[.424,.501,.593],.2,.15,.33);
 for(const s of [-1,1]){
  const side=panelSurface(doc,scene,'z',s,['Car_Paint'],155);
  gaps.push(side.line([[-72,46],[-73,-67],[-69,-75],[181,-75],[188,-68],[188,41]],1.94,1.12));
 }
 add('CarTown_DoorGap',gaps,[.007,.021,.026],.25,.48);
 const face=panelSurface(doc,scene,'x',1,['Chrome_Darker'],459);
 for(const y of [-8,-5,-2])slats.push(face.line([[-69,y],[69,y]],1.4,1.52));
 add('CarTown_Grille',slats,[.312,.369,.442],.62,.29);
 roundLights(doc,scene,[-143,-99,99,143],-3,478,12.1);
}

function markV(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 // The opera windows and windshield shared a transparent texture with
 // the marker lamps. Give the lower lamps their own clear covers.
 separateWindows(doc,scene,'Glass_IOR',p=>p.y>0,.51,true);
 finish(root,'Glass_IOR',[.498,.53,.581],.18,.12,.41).setBaseColorTexture(null);
 finish(root,'Glass',[.284,.353,.438],.24,.35);
 const ribs=[],tails=[],turns=[];
 for(const s of [-1,1]){
  const rear=panelSurface(doc,scene,'x',-1,['Glass_IOR'],440);
  const front=panelSurface(doc,scene,'x',1,['Glass_IOR'],435);
  tails.push(rear.line([[s*148,-43],[s*147,-13]],8,1.35));
  for(const y of [-39,-33,-27,-21,-15])ribs.push(rear.line([[s*145,y],[s*150,y]],1.7,2.24));
  turns.push(front.line([[s*149,-47],[s*149,-23]],6,1.2));
 }
 add('CarTown_StopLamp',tails,[.472,.006,.012],.22,.2);
 add('CarTown_TailRibs',ribs,[.193,.004,.009],.31,.26);
 add('CarTown_Indicator',turns,[.851,.176,.01],.34,.2);
}
