import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {compactPrimitive} from '@gltf-transform/functions';
import {detailFrame} from './catalog-details.mjs';
import {panelSurface} from './catalog-panels.mjs';
import {finish,splitFinish,lampCover,removeComponents,removeAccessory,softenPanels,weightNormals,collapseBackfaces} from './catalog-surfaces.mjs';

export const classicRepairs={
 CAR113:'Removed two stray sill dots on the 300 SL, separated the three side louvers on each wing and restored the headlamp bowls and glass.',
 CAR119:'Opened the paired headlamp shutters of the Camaro, retained the grille and fitted round lenses and bezels above the front bumper.',
 CAR152:'Fitted grille slats over both Lancer intakes, separated the lights from the windows and distinguished the brake discs from the alloys.',
 CAR161:'Separated the Civic rear light banks, indicators and clear reversing lenses, with distinct headlamp covers and satin wheels.',
 CAR168:'Fitted two rows of seats, trim, dash and steering wheel behind the Impreza glazing. Softened the door reflections and restored the red lamp lenses.',
 CAR173:'Separated the Skylark waterfall grille and wheel trim from the bumpers. Fitted reflector bowls beneath the fluted headlight glass.',
 CAR182:'Removed the X5 exporter line overlays and matched reverse faces. Fitted the missing curved rear glass, separated the lamp covers and softened body highlights.',
 CAR185:'Restored the Fiat Spider windscreen and upholstered seats, set the rear lamp colors and shaded the vent openings on the engine lid.',
 CAR221:'Fitted E-Class door seams and grille supports, separated the brake rotors and tinted the lamp covers and side glass.',
 CAR238:'Recessed and darkened the individual X1 grille slats, detailed the fog lamps, separated the lamp lenses and smoothed the fender and door highlights.',
};

function metal(doc,name,rgb,rough=.32,factor=.65){
 return doc.createMaterial('CarTown_'+name).setBaseColorFactor([...rgb,1])
  .setMetallicFactor(factor).setRoughnessFactor(rough);
}

// Both lamps share a local axis. Preserve the car's actual offset from
// the origin and keep the optical stack inside each measured aperture.
function roundLamps(doc,scene,{centers,y,z,r}){
 const {add}=detailFrame(doc,scene),rim=[],mirror=[],bulbs=[];
 for(const x of centers){
  rim.push(new T.TorusGeometry(r,.095*r,8,36).translate(x,y,z));
  const bowl=new T.SphereGeometry(.975*r,32,14).scale(1,1,.19).translate(x,y,z-.035*r);
  mirror.push(bowl);
  bulbs.push(new T.SphereGeometry(.23*r,16,8).scale(1,1,.54).translate(x,y,z+.132*r));
 }
 add('CarTown_LampBezel',rim,[.258,.291,.341],.72,.27);
 add('CarTown_LampBowl',mirror,[.349,.424,.504],.56,.2);
 add('CarTown_Bulb',bulbs,[.139,.183,.233],.29,.16);
}

function gullwing(doc,scene){
 const root=doc.getRoot();
 removeComponents(root,'Object_11',p=>Math.abs(p.x)>182 && p.y< -82 && p.z>50 && p.z<58,14);
 splitFinish(doc,scene,'main_color',p=>Math.abs(p.x)>.17 && p.z>.122 && p.z<.21 && p.y<0,
  metal(doc,'Louvers',[.045,.068,.089],.37,.45),true);
 splitFinish(doc,scene,'chrome',p=>p.z>.45 && Math.abs(p.x)>.12 && Math.abs(p.x)<.165 && p.y>-.029 && p.y<.018,
  metal(doc,'Reflector',[.38,.452,.53],.19,.58),true);
 const {add}=detailFrame(doc,scene),rims=[],bulbs=[],ribs=[];
 for(const x of [-142,142]){
  rims.push(new T.TorusGeometry(16.4,1.16,6,32).translate(x,-5,473.7));
  bulbs.push(new T.SphereGeometry(5.4,16,8).scale(1,1,.61).translate(x,-5,473.6));
  for(const dx of [-12,-8,8,12]){
   const h=2*Math.sqrt(225-dx*dx);
   ribs.push(new T.BoxGeometry(1.05,h,1.1).rotateX(-.064).translate(x+dx,-5,474.6));
  }
 }
 add('CarTown_LampBezel',rims,[.163,.194,.23],.58,.29);
 add('CarTown_Bulb',bulbs,[.57,.669,.757],.43,.16);
 add('CarTown_LensRibs',ribs,[.266,.327,.416],.45,.23);
 finish(root,'Material',[.386,.554,.694],.15,.12,.36).setExtension('KHR_materials_transmission',null);
 finish(root,'Material.003',[.951,.185,.005],.22,.16,.53).setExtension('KHR_materials_transmission',null);
 finish(root,'Material.004',[.024,.045,.07],.16,.13,.64);
 finish(root,'mid-chrome',[.31,.341,.382],.31,.69);
}

function camaro(doc,scene){
 const root=doc.getRoot();
 // The twelve narrow shutter sections have their own islands. Clearing
 // them exposes the original lamp recesses without cutting the main grille.
 removeComponents(root,'Object_13',p=>Math.abs(p.x)>112 && Math.abs(p.x)<156 && p.y> -19 && p.y<14 && p.z>460,104);
 roundLamps(doc,scene,{centers:[-136.6,133.4],y:-2.4,z:464.2,r:15.7});
 finish(root,'Meshpart6Mtl',[.238,.272,.31],.33,.69);
 finish(root,'Meshpart5Mtl',[.014,.019,.027],.43,.35);
 finish(root,'Windows1Mtl',[.021,.039,.061],.19,.09,.63);
}

function civic(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 const rear=panelSurface(doc,scene,'z',-1,['Glass_02_MAT','Glass_MAT'],420);
 const amber=[],seams=[];
 for(const s of [-1,1]){
  const shift=s===1?3:0;
  const stripe=(h,w)=>rear.line([[s*(144+shift),h],[s*(163+shift),h],[s*(182+shift),h-2]],w,1.05);
  amber.push(stripe(33,10));
  for(const h of [4,27,39])seams.push(stripe(h,1.6));
 }
 add('CarTown_Indicator',amber,[.852,.152,.006],.16,.24);
 add('CarTown_LensRibs',seams,[.16,.008,.009],.22,.26);
 splitFinish(doc,scene,'Glass_02_MAT',p=>p.z<-.412,lampCover(doc,true)
  .setBaseColorFactor([.435,.004,.011,.9]),true);
 splitFinish(doc,scene,'Glass_MAT',p=>p.z<-.45 && p.y<.03,
  metal(doc,'ReversingLamp',[.42,.517,.591],.21,.35),true);
 splitFinish(doc,scene,'Glass_MAT',p=>p.z>.36,lampCover(doc),true);
 finish(root,'Glass_02_MAT',[.79,.18,.012],.26,.22,.75);
 finish(root,'Silver_MAT',[.235,.269,.311],.29,.7);
 finish(root,'Black_MAT',[.012,.016,.021],.51,.17);
}

function skylark(doc,scene){
 const root=doc.getRoot();
 splitFinish(doc,scene,'material_1',p=>p.z>.437 && Math.abs(p.x)<.117 && p.y<-.008 && p.y>-.081,
  metal(doc,'Grille',[.176,.204,.235]),true);
 splitFinish(doc,scene,'material_1',p=>Math.abs(p.x)>.152 && Math.abs(p.z)>.18 && Math.abs(p.z)<.39 && p.y<.007,
  metal(doc,'Hubcap',[.263,.307,.35],.26,.71),true);
 splitFinish(doc,scene,'material_2',p=>p.z>.445 && Math.abs(p.x)>.13,lampCover(doc),true);
 splitFinish(doc,scene,'material_1',p=>p.z>.449 && p.z<.451 && Math.abs(p.x)>.132,
  metal(doc,'Reflector',[.305,.371,.432],.25,.52),true);
 finish(root,'material_1',[.473,.532,.591],.26,.76);
 finish(root,'material_2',[.038,.067,.089],.19,.11,.46);
 finish(root,'material_9',[.732,.718,.66],.6,.04);
 finish(root,'material_10',[.014,.017,.021],.67,.03);
}

// A solid windscreen hid an empty shell. The front seats sit under the
// B pillars, leaving room for the rear bench and the sloping rear window.
function impreza(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 const pad=(w,h,d,r,x,y,z,tilt=0)=>new RoundedBoxGeometry(w,h,d,1,r).rotateX(tilt).translate(x,y,z);
 const cabin=[pad(325,14,425,5,0,-35,-59),pad(303,26,84,9,0,29,146),
  pad(93,21,46,9,74,47,132),pad(46,46,177,6,0,-6,22),pad(283,17,86,6,0,55,-306)];
 const seats=[pad(291,28,100,9,0,-1,-204),pad(280,91,32,10,0,31,-255,-.26)];
 const cloth=[];
 for(const s of [-1,1]){
  const x=78*s;
  cabin.push(pad(11,81,404,4,162*s,1,-61),pad(25,11,129,5,151*s,12,-5));
  seats.push(pad(56,25,27,8,x,82,-270,-.22),pad(103,27,112,9,x,-4,0),
   pad(109,102,30,13,x,46,-51,-.22),pad(54,32,26,10,x,108,-65,-.22));
  for(const side of [-1,1])seats.push(pad(21,75,28,9,x+side*44,44,-35,-.22));
  cloth.push(pad(63,70,11,5,x,48,-35,-.22),pad(66,11,74,4,x,7,12),
   pad(71,57,10,4,x,39,-239,-.26));
 }
 cabin.push(new T.TorusGeometry(32,3.6,8,32).toNonIndexed().rotateX(.48).translate(75,50,79),
  pad(62,8,6,3,75,52,79),pad(9,34,6,3,75,36,72,.48),pad(22,19,42,7,75,44,93,.48));
 add('CarTown_Cockpit',cabin,[.022,.03,.048],.08,.55);
 add('CarTown_Seats',seats,[.052,.063,.082],.05,.64);
 add('CarTown_Upholstery',cloth,[.038,.133,.281],.04,.71);
 finish(root,'Window',[.027,.044,.069],.16,.1,.51).setExtension('KHR_materials_transmission',null);
 finish(root,'Clear',[.425,.528,.64],.18,.12,.36);
 finish(root,'material',[.462,.004,.009],.22,.15,.78).setExtension('KHR_materials_transmission',null);
 finish(root,'material_20',[.447,.255,.086],.31,.64);
 finish(root,'Matte_Shiny',[.014,.018,.022],.33,.13);
 finish(root,'Dark_Chrome',[.037,.047,.062],.33,.5);
 const doors=root.listNodes().find(n=>n.getName()==='Doors_Car Paint_0').getMesh().listPrimitives()[0];
 // The door jamb shares vertices with its outer skin. Weight the broad
 // faces first to stop the small return lips pulling their normals inward.
 weightNormals(root,'Car_Paint',(n,part)=>part===doors && Math.abs(n.x)>.79);
 softenPanels(root,'Car_Paint',n=>Math.abs(n.x)>.83);
 sideSeams(doc,scene,'x','Car_Paint',[
  [[-275,40],[-275,14],[-263,-4],[-238,-27],[-222,-44],[-214,-58],[-207,-84],[-205,-95],
   [159,-95],[164,-38],[164,3],[159,37]],
  [[-74,41],[-67,14],[-63,-49],[-65,-95]],
 ]);
}

// Mesh on the two upper scoops and the intercooler opening. Both painted
// surrounds curve away from the center, so project the fins onto the inset.
function lancer(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 const grille=panelSurface(doc,scene,'z',1,['phong1'],457);
 const bars=[],fins=[];
 for(const side of [-1,1]){
  for(const y of [-26,-32])bars.push(grille.line([[8*side,y],[56*side,y]],1.42,1.72));
  for(let x=12;x<=53;x+=8)fins.push(grille.line([[x*side,-36],[x*side,-22]],1.2,.92));
 }
 for(let y=-100;y<=-67;y+=5)bars.push(grille.line([[-53,y],[53,y]],1.05,1.62));
 for(let x=-49;x<=49;x+=14)fins.push(grille.line([[x,-104],[x,-64]],1.6,.83));
 add('CarTown_Grille',bars,[.093,.111,.131],.67,.37);
 add('CarTown_GrilleSupport',fins,[.052,.066,.087],.5,.42);
 finish(root,'windows',[.022,.045,.057],.16,.1,.58);
 splitFinish(doc,scene,'windows',p=>p.z<-.42,lampCover(doc,true),true);
 splitFinish(doc,scene,'windows',p=>p.z>.37,lampCover(doc),true);
 finish(root,'wheel',[.266,.29,.329],.32,.68);
 finish(root,'disk',[.47,.505,.55],.35,.6).setBaseColorTexture(null);
 finish(root,'lights',[.66,.731,.821],.21,.48);
 finish(root,'standardSurface1',[.061,.073,.088],.43,.36);
}

// SketchUp exported a wire copy and a reverse triangle for almost every
// surface. Paired panes darken twice, and the two sides simplify differently.
function x5(doc,scene){
 const root=doc.getRoot();
 removeAccessory(root,n=>n.getMesh().listPrimitives().every(p=>p.getMode()===1 &&
  p.getMaterial().getName().startsWith('edge_color')),274);
 for(const mesh of root.listMeshes())for(const part of mesh.listPrimitives()){
  collapseBackfaces(part);
  compactPrimitive(part);
 }
 rearGlass(doc,scene);
 splitFinish(doc,scene,'HeadLights_Glass',p=>p.z>.36,
  lampCover(doc).setBaseColorFactor([.19,.265,.35,.42]),true);
 splitFinish(doc,scene,'Color_M02',p=>p.z>.37 && p.y<.018,metal(doc,'Reflector',[.187,.241,.295],.25,.59),true);
 splitFinish(doc,scene,'Color_M01',p=>p.z>.37 && p.y<.018,metal(doc,'Projector',[.444,.531,.622],.21,.44),true);
 finish(root,'HeadLights_Glass',[.422,.006,.016],.21,.18,.68).setName('CarTown_RedLens');
 finish(root,'Windows',[.022,.043,.071],.18,.12,.63);
 finish(root,'Grille1',[.025,.032,.042],.41,.29);
 finish(root,'Grille2',[.018,.023,.03],.38,.41);
 finish(root,'Rims1',[.216,.237,.265],.3,.7);
 finish(root,'Lights',[.37,.425,.491],.21,.32,.48);
 softenPanels(root,'Marina_Bay_Blue_Metallic',n=>Math.abs(n.x)>.79 || Math.abs(n.z)>.86);
}

function x1(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 // Preserve the chrome perimeter and move only the original vertical
 // vanes back into their openings. The source batches them with wheel trim.
 const grille=metal(doc,'Grille',[.038,.051,.069],.31,.54);
 splitFinish(doc,scene,'Material_1',p=>p.x>.473 && Math.abs(p.z)>.007 &&
  Math.abs(p.z)<.071 && p.y>-.046 && p.y<.003,grille,true);
 const {unit}=detailFrame(doc,scene);
 for(const node of root.listNodes())for(const part of node.getMesh()?.listPrimitives()??[]){
  if(part.getMaterial()!==grille)continue;
  compactPrimitive(part);
  const inv=new T.Matrix4().fromArray(node.getWorldMatrix()).invert();
  const delta=new T.Vector3(-4.9*unit,0,0).applyMatrix3(new T.Matrix3().setFromMatrix4(inv));
  const pos=part.getAttribute('POSITION');
  for(let i=0;i<pos.getCount();i++)pos.setElement(i,new T.Vector3(...pos.getElement(i,[])).add(delta).toArray());
 }
 const rims=[],bulbs=[];
 for(const s of [-1,1]){
  const theta=Math.PI/2-s*.35;
  rims.push(new T.TorusGeometry(9.7,1.35,6,28).rotateY(theta).translate(457.8,-48.5,s*150));
  bulbs.push(new T.SphereGeometry(9.1,20,8).scale(1,1,.27).rotateY(theta).translate(456.8,-48.5,s*150));
 }
 add('CarTown_FogRim',rims,[.039,.056,.071],.49,.32);
 add('CarTown_FogLamp',bulbs,[.343,.447,.565],.42,.21);
 splitFinish(doc,scene,'Material_8',p=>p.x>.37 && p.y>-.036,lampCover(doc),true);
 splitFinish(doc,scene,'Material_8',p=>p.x<-.39 && p.y<.08,lampCover(doc,true),true);
 finish(root,'Material_8',[.023,.046,.073],.16,.12,.59);
 finish(root,'Material_4',[.017,.023,.031],.47,.21);
 finish(root,'Material_5',[.174,.216,.261],.3,.59);
 finish(root,'Material_9',[.483,.007,.011],.22,.16,.73);
 finish(root,'Material_1',[.208,.238,.269],.29,.64);
 softenPanels(root,'Material_0',n=>Math.abs(n.z)>.73);
}

function sideSeams(doc,scene,axis,paint,paths){
 const {add}=detailFrame(doc,scene),lines=[];
 for(const s of [-1,1]){
  const side=panelSurface(doc,scene,axis,s,[paint],158);
  for(const path of paths)lines.push(side.line(path,1.74,.66));
 }
 add('CarTown_DoorGap',lines,[.015,.026,.043],.11,.53);
}

function spider(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 const deck=panelSurface(doc,scene,'y',1,['paint'],29);
 const vents=[],turns=[];
 const rear=panelSurface(doc,scene,'z',1,['Material.001'],475);
 for(const side of [-1,1]){
  for(let j=0;j<10;j++){
   const x=side*(24+j*11);
   vents.push(deck.line([[x,373],[x,415]],4.9,1.05));
  }
  turns.push(rear.line([[side*135,-2],[side*149,-2]],10,1.12));
 }
 add('CarTown_EngineVents',vents,[.024,.014,.018],.07,.61);
 add('CarTown_Indicator',turns,[.87,.163,.007],.15,.26);
 finish(root,'Cristal.001',[.057,.104,.135],.16,.09,.34);
 finish(root,'Cristal',[.417,.554,.692],.19,.17,.38);
 finish(root,'Seats',[.406,.186,.082],.53,.05);
 finish(root,'Material.001',[.595,.007,.012],.24,.16,.81)
  .setBaseColorTexture(null).setExtension('KHR_materials_transmission',null);
 finish(root,'metal.002',[.221,.248,.28],.33,.6);
 finish(root,'Chrome',[.36,.398,.441],.28,.7);
}

function eClass(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 sideSeams(doc,scene,'z','Body_Color',[
  [[-183,42],[-193,20],[-199,1],[-200,-41],[-197,-80],[-192,-89],[29,-88],
   [172,-85],[176,-65],[188,-40],[210,-15],[244,6],[258,25],[267,54]],
  [[39,49],[31,16],[29,-34],[32,-86]],
 ]);
 const supports=[];
 for(const s of [-1,1])for(const z of [11,25,39,53,66]){
  supports.push(new T.BoxGeometry(3,33,1.83).rotateZ(-.31).translate(-481+z*z*.0018,-20,s*z));
 }
 add('CarTown_Grille',supports,[.061,.08,.104],.5,.39);
 splitFinish(doc,scene,'Translucent_Glass_Gray',p=>p.x<-.38,lampCover(doc),true);
 splitFinish(doc,scene,'M_0133_Gray',p=>Math.abs(p.z)<.165,metal(doc,'Rotor',[.246,.274,.302],.36,.61),true);
 finish(root,'M_0131_Silver.006',[.281,.322,.378],.29,.69);
 finish(root,'M_0134_DimGray',[.11,.128,.148],.31,.59);
 finish(root,'Chrome_02',[.301,.334,.366],.31,.71);
 finish(root,'Translucent_Glass_Gray',[.022,.043,.064],.17,.13,.61);
 finish(root,'Translucent_Glass_Gray.001',[.022,.043,.064],.17,.13,.61);
 finish(root,'Taillight_Glass',[.303,.005,.011],.21,.2,.78);
 weightNormals(root,'Body_Color',n=>Math.abs(n.z)>.86);
 softenPanels(root,'Body_Color',n=>Math.abs(n.z)>.83);
}

// The X5 has side panes and a panoramic roof, but an open hatch window.
// Each row follows the lip of the aperture, from the wiper to the spoiler.
// Curvature peaks on the centerline. The seal extends under the frame.
function rearGlass(doc,scene){
 const {add}=detailFrame(doc,scene);
 const rows=[
  [75,138,-448,-469],[79,139,-445,-468],[86,137,-440,-462],
  [99,134,-428,-451],[116,130,-411,-435],[131,125,-399,-419],
  [140,124,-391,-409],[146,120,-386,-402],
 ];
 const xyz=[],glass=[],seal=[],steps=22;
 for(const [j,[y,w,edge,mid]] of rows.entries())for(let k=0;k<=steps;k++){
  const t=2*k/steps-1,i=xyz.length/3;
  xyz.push(t*w,y,mid+t*t*(edge-mid));
  if(j && k){
   const a=i-steps-2,b=i-1;
   const strip=j===1 || j===rows.length-1 || k===1 || k===steps?seal:glass;
   strip.push(a,b,a+1,b,i,a+1);
  }
 }
 const shape=idx=>new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(xyz,3)).setIndex(idx);
 add('CarTown_RearGlass',[shape(glass)],[.021,.04,.069],.12,.17);
 finish(doc.getRoot(),'CarTown_RearGlass',[.021,.04,.069],.17,.12,.72);
 add('CarTown_WindowSeal',[shape(seal)],[.017,.022,.029],.1,.46);
}

const builders={
 CAR113:gullwing,CAR119:camaro,CAR152:lancer,CAR161:civic,CAR168:impreza,
 CAR173:skylark,CAR182:x5,CAR185:spider,CAR221:eClass,CAR238:x1,
};

export function repairClassic(id,doc,scene){
 builders[id](doc,scene);
}
