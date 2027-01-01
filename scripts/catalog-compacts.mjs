import * as T from 'three';
import {fitCabin} from './catalog-cabins.mjs';
import {detailFrame} from './catalog-details.mjs';
import {panelSurface} from './catalog-panels.mjs';
import {finish,lampCover,removeComponents,softenPanels,smoothIslands,splitFinish} from './catalog-surfaces.mjs';

export const compactRepairs={
 CAR242:'Separated the PT Cruiser twin grille from the body, restored clear front and red rear lamps and fitted five sweeping bright spokes.',
 CAR248:'Separated the Idea headlight covers and reflectors from the windscreen, added rear indicator bands and fitted seven curved spokes.',
 CAR250:'Separated the Escort rally lamps, restored the rear lenses and trim and fitted four wide, machined spokes.',
 CAR269:'Rounded the Up body reflections, fitted curved optics and separated the vertical tail lamps. Fitted five swept two-tone spokes.',
 CAR272:'Raised both Corcel side panes, fitted fluted headlamp bowls, grille and turn lamps, and replaced the generic wheels with stamped rims and domed hubcaps.',
 CAR278:'Replaced the opaque City window atlas regions with clear glazing and fitted a cabin. Separated the handles from the grille and built five twin spokes.',
 CAR311:'Built the Monza interior, door trim and lamp chambers, fitted a backing inside the grille and replaced the generic wheels with six-spoke alloys.',
 CAR314:'Smoothed the Picasso shell and windows, built seats, headlamps and rear indicators, and fitted model-specific wheels.',
 CAR317:'Rebuilt the Punto lamp clusters and cabin, traced the long doors and fitted new rims.',
 CAR319:'Smoothed the Fiesta body and glass, separated the lamp lenses and fitted a cabin around the original steering wheel and new alloys.',
 CAR321:'Fitted the Landau with a ribbed grille, paired lamps, a cabin and thin whitewall wheels with full hubcaps.',
 CAR328:'Rebuilt the XJ cabin, chrome sills and twin pairs of headlamps and fitted ten-spoke alloys.',
 CAR330:'Separated the 2107 windows from the lamps and dashboard, rebuilt the clusters and fitted dark sidewalls and six-slot rims.',
 CAR341:'Removed the cloudy Renault 9 window texture, restored seat fabrics and detailed the headlamps, rear clusters and steel wheels.',
};

// Follow a slanted rectangular lens. Each reflector has a central bulb
// and a ring set behind the prismatic stripes of the clear cover.
function rectangularLights(doc,scene,{material,center,y,r,span,min}){
 const {add}=detailFrame(doc,scene);
 const face=panelSurface(doc,scene,'x',1,[material],min);
 const lines=[],rings=[],bulbs=[];
 for(const side of [-1,1]){
  const z=side*center;
  const loop=Array.from({length:27},(_,i)=>{
   const a=Math.PI*i/13;
   return [z+1.18*r*Math.cos(a),y+r*Math.sin(a)];
  });
  rings.push(face.line(loop,2.7,1.06));
  for(let i=-4;i<=4;i++){
   const u=z+i*span/4;
   lines.push(face.line([[u,y-r-1],[u,y+r+1]],.92,1.98));
  }
  bulbs.push(new T.SphereGeometry(r*.43,16,8).scale(.67,1,1).translate(...face.point(z,y,1.38)));
 }
 add('CarTown_LensRibs',lines,[.379,.477,.567],.4,.22);
 add('CarTown_Reflector',rings,[.111,.146,.197],.6,.26);
 add('CarTown_Bulb',bulbs,[.567,.648,.732],.54,.21);
}

function corcel(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 // Replace the partly lowered panes. Keep the divided quarter lights,
 // windscreen and rear glass that share the same material.
 removeComponents(root,'Body_23',p=>p.x> -71 && p.x<100 && p.y<73 && Math.abs(p.z)>154,16);
 const panels=[];
 for(const s of [-1,1]){
  const xyz=[],idx=[];
  for(const [y,left,right,depth] of [[49,-99,104,161.1],[73,-95,99,154.4],
   [94,-91,94,148.7],[117,-86,73,142.9],[133,-81,54,138.9]]){
   const i=xyz.length/3;
   xyz.push(left,y,s*depth,right,y,s*depth);
   if(i>0)idx.push(i-2,i-1,i,i,i-1,i+1);
  }
  panels.push(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(xyz,3)).setIndex(idx));
 }
 add('CarTown_Window',panels,[.018,.037,.063],.1,.18);
 for(const name of ['CarTown_Window','material_22'])finish(root,name,[.025,.046,.07],.18,.12,.58);
 rectangularLights(doc,scene,{material:'material_16',center:123,y:-9.5,r:12,span:20,min:440});
 finish(root,'material_16',[.305,.376,.465],.23,.49);
 finish(root,'Color_A02',[.834,.142,.006],.24,.21);
 finish(root,'Color_A11',[.49,.007,.012],.23,.21);
 finish(root,'Color_006',[.083,.1,.123],.34,.61);
 finish(root,'Metal_Aluminum_Anodized',[.336,.379,.432],.29,.7);
 finish(root,'CarTown_Pearl',[.047,.052,.061],.62,.03);
 softenPanels(root,'Color_D11',n=>Math.abs(n.z)>.87);
 const ribs=[],tail=panelSurface(doc,scene,'x',-1,['Color_A11'],452);
 for(const s of [-1,1])for(const h of [-9,-3,3,9])ribs.push(tail.line([[102*s,h],[164*s,h]],1.33,.94));
 add('CarTown_TailRibs',ribs,[.205,.006,.014],.21,.25);
}

// Handles and shut lines on the two side skins. A rub strip remains
// proud of the handle recess and the lower section of the door.
function sideDoors(doc,scene,{panels,paths,handles,min=140}){
 const {add}=detailFrame(doc,scene),gaps=[],pads=[],grips=[];
 for(const side of [-1,1]){
  const door=panelSurface(doc,scene,'z',side,panels,min);
  for(const path of paths)gaps.push(door.line(path,1.85,.9));
  for(const [x,y,w] of handles){
   pads.push(door.block(x,y,w+3,9,3,.6,1.5));
   grips.push(door.block(x,y+1.5,w,3.3,4,2.6,1.3));
  }
 }
 if(gaps.length)add('CarTown_DoorGap',gaps,[.018,.026,.036],.16,.54);
 if(pads.length){
  add('CarTown_HandlePocket',pads,[.014,.019,.026],.14,.43);
  add('CarTown_Handle',grips,[.23,.256,.288],.61,.29);
 }
}

function monza(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 sideDoors(doc,scene,{panels:['base','black_claro'],paths:[
  [[-104,30],[-104,-37],[-99,-89],[-94,-96],[151,-96],[157,-88],[158,-21],[151,29]],
 ],handles:[[-72,7,36]]});
 fitCabin(doc,scene,{dash:173,front:-55,rear:-227,shelf:-308,w:157,y:32,h:105,cloth:[.139,.169,.193]});
 rectangularLights(doc,scene,{material:'farol',center:122,y:-15.8,r:12,span:23,min:435});
 const rear=panelSurface(doc,scene,'x',-1,['Materiais'],460);
 const ribs=[],turns=[],reverse=[];
 for(const s of [-1,1]){
  const bar=(a,b,y,w)=>rear.line([[a*s,y],[b*s,y]],w,1.05);
  turns.push(bar(143,171,-5,10));
  reverse.push(bar(101,118,-21,10));
  for(const y of [-28,-15,-11,1])ribs.push(bar(100,170,y,1.6));
 }
 add('CarTown_TailRibs',ribs,[.126,.007,.018],.16,.25);
 add('CarTown_Indicator',turns,[.8,.145,.009],.16,.21);
 add('CarTown_ReversingLamp',reverse,[.449,.53,.633],.31,.24);
 add('CarTown_GrilleLiner',[new T.BoxGeometry(4,34,184).translate(452,-17,0)],[.011,.015,.022],.19,.54);
 splitFinish(doc,scene,'vidros',p=>Math.abs(p.z)>.177,doc.createMaterial('CarTown_Mirror')
  .setBaseColorFactor([.289,.341,.394,1]).setMetallicFactor(.77).setRoughnessFactor(.23),true);
 finish(root,'vidros',[.016,.036,.058],.18,.1,.64);
 finish(root,'farol',[.133,.177,.236],.31,.4).setEmissiveFactor([0,0,0]);
 for(const [name,color] of [['Materiais',[.474,.005,.014]],['orange',[.828,.137,.005]]]){
  finish(root,name,color,.21,.18).setExtension('KHR_materials_emissive_strength',null).setEmissiveFactor([0,0,0]);
 }
 finish(root,'CarTown_Pearl',[.021,.026,.03],.61,.03);
 finish(root,'borrachas',[.037,.045,.058],.39,.31);
}

function ptCruiser(doc,scene){
 const root=doc.getRoot();
 // The two sets of horizontal bars straddle a painted bumper. Keep that
 // bridge, the wing badge and the fenders on the original paint channel.
 const grille=doc.createMaterial('CarTown_Grille').setBaseColorFactor([.224,.259,.31,1])
  .setMetallicFactor(.71).setRoughnessFactor(.3);
 splitFinish(doc,scene,'Paint1Mtl.001',p=>p.x>.419 && Math.abs(p.z)<.091 &&
  ((p.y>-.048 && p.y<.014) || (p.y<-.083 && p.y>-.12)),grille,true);
 splitFinish(doc,scene,'TaillightGlass1Mtl.001',p=>p.x<-.375,lampCover(doc,true),true);
 finish(root,'TaillightGlass1Mtl.001',[.438,.54,.627],.2,.18,.44).setName('CarTown_ClearLens').setBaseColorTexture(null);
 finish(root,'HeadlightGlass1Mtl.001',[.48,.588,.713],.15,.12,.34).setExtension('KHR_materials_transmission',null);
 finish(root,'Windows1Mtl.002',[.023,.04,.066],.18,.11,.62);
 finish(root,'Plastic1Mtl.001',[.024,.03,.039],.46,.21);
 softenPanels(root,'Paint1Mtl.001',n=>Math.abs(n.z)>.79);
}

function idea(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 rectangularLights(doc,scene,{material:'Material_2',center:146,y:-39,r:13,span:28,min:425});
 splitFinish(doc,scene,'Material_2',p=>p.x>.4,lampCover(doc),true);
 splitFinish(doc,scene,'Material_4',p=>p.x<-.35 && p.y<-.135 && p.z<-.04,
  doc.createMaterial('CarTown_Exhaust').setBaseColorFactor([.08,.1,.125,1]).setMetallicFactor(.59).setRoughnessFactor(.42),true);
 finish(root,'Material_2',[.022,.045,.07],.17,.12,.61);
 finish(root,'Material_13',[.191,.247,.313],.24,.55);
 finish(root,'Material_16',[.394,.005,.016],.21,.23).setEmissiveFactor([0,0,0]);
 finish(root,'Material_17',[.366,.435,.512],.22,.31);
 finish(root,'Material_1',[.022,.027,.034],.48,.16);
 finish(root,'Material_6',[.014,.017,.023],.53,.09);
 const lens=panelSurface(doc,scene,'x',-1,['Material_17'],430);
 const bands=[];
 for(const s of [-1,1])bands.push(lens.line([[167*s,34],[200*s,34]],12,.91));
 add('CarTown_Indicator',bands,[.778,.153,.008],.19,.23);
 softenPanels(root,'Material_0',n=>Math.abs(n.z)>.84);
}

function escort(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 // The small rally lamps at the bumper have their own reflector and
 // retain the original guard. Keep them independent of the main lenses.
 splitFinish(doc,scene,'GLASS_shader_headlight',p=>p.x>.49 && Math.abs(p.z)<.08,lampCover(doc),true);
 for(const [name,rgb,alpha] of [
  ['GLASS_orange',[.85,.141,.006],.73],['GLASS_red',[.473,.004,.014],.75],
  ['GLASS_shader_headlight',[.289,.42,.572],.36],['GLASS_shader_normals',[.42,.496,.567],.66],
 ])finish(root,name,rgb,.2,.19,alpha).setExtension('KHR_materials_transmission',null);
 finish(root,'XR3_metal',[.25,.28,.316],.31,.65);
 finish(root,'XR3_chrome',[.341,.378,.413],.28,.71);
 finish(root,'GLASS_shader',[.026,.048,.073],.17,.13,.57);
 softenPanels(root,'material',n=>Math.abs(n.z)>.88);
 const lens=panelSurface(doc,scene,'x',-1,['GLASS_red','GLASS_shader_normals'],454);
 const lines=[];
 for(const side of [-1,1])for(const y of [-39,-28]){
  lines.push(lens.line([[80*side,y],[155*side,y]],1.72,1.31));
 }
 add('CarTown_TailRibs',lines,[.085,.012,.018],.25,.24);
}

function up(doc,scene){
 const root=doc.getRoot();
 rectangularLights(doc,scene,{material:'Solid_Glass',center:151,y:-25,r:13,span:20,min:405});
 splitFinish(doc,scene,'Solid_Glass',p=>p.x>.355 && p.y>-.055,lampCover(doc),true);
 splitFinish(doc,scene,'Solid_Glass',p=>p.x<-.39 && p.y<.066,lampCover(doc,true),true);
 finish(root,'Color_A01_1',[.471,.006,.013],.21,.17,.76);
 finish(root,'Color_A01_2',[.402,.005,.013],.24,.16,.81);
 finish(root,'Window',[.021,.041,.066],.17,.13,.55);
 finish(root,'Color_C01',[.662,.149,.007],.23,.16);
 finish(root,'GlossBlack',[.013,.018,.024],.21,.37);
 softenPanels(root,'BodyPaint',n=>Math.abs(n.z)>.71 || n.y>.81);
}

function city(doc,scene){
 const root=doc.getRoot();
 // The front and rear badges are mapped to the same texture as the black
 // windows. Keep the badges and their lettering on the original atlas.
 const glass=doc.createMaterial('CarTown_Window').setBaseColorFactor([.023,.043,.069,.6])
  .setRoughnessFactor(.17).setMetallicFactor(.11).setDoubleSided(true).setAlphaMode('BLEND');
 splitFinish(doc,scene,'Kaca',p=>p.x>-.43 && p.x<.29 && p.y>.042,glass,true);
 fitCabin(doc,scene,{dash:201,front:-52,rear:-242,shelf:-399,w:145,y:45,h:95,parcel:32,
  cloth:[.17,.174,.18],seat:[.072,.077,.081]});
 finish(root,'TransLampu',[.381,.51,.654],.17,.12,.31);
 splitFinish(doc,scene,'Chrome',p=>Math.abs(p.z)>.16 && p.x<.05 && p.y>.025,
  doc.createMaterial('CarTown_Handle').setBaseColorFactor([.289,.317,.358,1])
   .setRoughnessFactor(.24).setMetallicFactor(.7),true);
 finish(root,'Black80_Blin',[.017,.024,.031],.29,.35);
 finish(root,'Chrome',[.384,.43,.497],.27,.67);
 softenPanels(root,'Body',n=>Math.abs(n.z)>.85);
}

function picasso(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 smoothIslands(root,'Paint',.83);
 smoothIslands(root,'BlackGlass',.68);
 finish(root,'BlackGlass',[.02,.045,.068],.16,.1,.61);
 fitCabin(doc,scene,{dash:247,front:-49,rear:-250,shelf:-397,w:170,y:51,h:110,cloth:[.114,.156,.198],parcel:14});
 rectangularLights(doc,scene,{material:'Headlight',center:153,y:-8,r:10,span:14,min:390});
 finish(root,'Headlight',[.18,.23,.283],.23,.53);
 finish(root,'Tail',[.43,.007,.013],.23,.18);
 finish(root,'material_0',[.379,.435,.51],.25,.38);
 const lamp=panelSurface(doc,scene,'x',-1,['Tail','material_0'],430);
 const turns=[],ribs=[];
 for(const s of [-1,1]){
  turns.push(lamp.line([[157*s,39],[180*s,39]],8,1.3));
  for(const y of [3,9,32])ribs.push(lamp.line([[156*s,y],[181*s,y]],1.7,1.2));
 }
 add('CarTown_Indicator',turns,[.81,.16,.009],.19,.21);
 add('CarTown_TailRibs',ribs,[.18,.006,.013],.3,.25);
}

function punto(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 for(const name of ['Windows','material_16','material_17','material','material_15']){
  finish(root,name,[.017,.036,.057],.17,.12,.59);
 }
 fitCabin(doc,scene,{dash:200,front:-118,rear:-311,shelf:-413,w:169,y:12,h:109,parcel:20,
  driver:-1,cloth:[.124,.156,.177]});
 rectangularLights(doc,scene,{material:'M_0048_PaleGoldenrod',center:122,y:-69,r:9.5,span:19,min:415});
 finish(root,'M_0048_PaleGoldenrod',[.18,.24,.31],.22,.55);
 finish(root,'M_0050_LemonChiffon',[.89,.239,.019],.24,.23);
 splitFinish(doc,scene,'M_0038_Orange',p=>p.x<-.32,lampCover(doc,true).setBaseColorFactor([.34,.005,.016,.93]),true);
 finish(root,'M_0038_Orange',[.86,.152,.006],.24,.16);
 finish(root,'M_0025_Coral',[.493,.008,.016],.22,.19);
 finish(root,'Color_M00',[.075,.082,.095],.39,.57);
 const rear=panelSurface(doc,scene,'x',-1,['M_0025_Coral'],390);
 const bar=y=>[-1,1].map(s=>rear.line([[164*s,y],[183*s,y]],7.5,1.3));
 add('CarTown_Indicator',bar(18),[.83,.17,.009],.19,.21);
 add('CarTown_ReversingLamp',bar(-10),[.43,.53,.632],.32,.25);
 sideDoors(doc,scene,{panels:['M_0131_Silver','M_0136_Charcoal','M_0135_DarkGray'],min:183,
  paths:[[[-151,5],[-151,-99],[-141,-130],[171,-130],[184,-122],[185,5]]],handles:[]});
}

function fiesta(doc,scene){
 const root=doc.getRoot();
 smoothIslands(root,'primary',.82);
 smoothIslands(root,'glass',.76);
 rectangularLights(doc,scene,{material:'glass',center:149,y:-11,r:9,span:18,min:382});
 splitFinish(doc,scene,'glass',p=>p.x>.36 && p.y<.022,lampCover(doc),true);
 finish(root,'glass',[.025,.044,.068],.17,.13,.59);
 fitCabin(doc,scene,{dash:193,front:-54,rear:-264,shelf:-396,w:164,y:50,h:108,
  parcel:12,existingWheel:true,driver:-1,cloth:[.106,.135,.176]});
}

// Two independent lamps on each side. Use the depth at each lamp, since
// the outer pair sit further back on the swept nose of the Jaguar.
function quadLamps(doc,scene,materials,centers,y,r){
 const {add}=detailFrame(doc,scene),lens=panelSurface(doc,scene,'x',1,materials,450);
 const bezels=[],bowls=[],cores=[];
 for(const s of [-1,1])for(const z of centers){
  const p=lens.point(s*z,y,1.7);
  bezels.push(new T.TorusGeometry(r,1.42,7,32).rotateY(Math.PI/2).translate(...p));
  bowls.push(new T.SphereGeometry(r-.8,22,14).scale(.29,1,1).translate(...p));
  cores.push(new T.TorusGeometry(r*.55,1.09,6,24).rotateY(Math.PI/2).translate(p.x+r*.26,y,p.z));
 }
 add('CarTown_Bezel',bezels,[.466,.532,.594],.76,.23);
 add('CarTown_Reflector',bowls,[.223,.282,.35],.59,.24);
 add('CarTown_LampRing',cores,[.471,.564,.68],.37,.23);
}

function landau(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 fitCabin(doc,scene,{dash:179,front:-15,rear:-151,shelf:-222,w:139,y:46,h:77,
  parcel:11,cloth:[.145,.109,.087],seat:[.089,.061,.043]});
 finish(root,'glass',[.024,.042,.066],.18,.11,.56);
 finish(root,'chassis.6',[.013,.016,.021],.58,.07);
 finish(root,'Material.001',[.398,.007,.014],.21,.2);
 finish(root,'Material.002',[.016,.023,.033],.41,.24);
 finish(root,'lanternas.0',[.172,.205,.263],.21,.47);
 finish(root,'CarTown_Pearl',[.632,.605,.528],.59,.05);
 quadLamps(doc,scene,['lanternas.0'],[91,130],-6,9.9);
 const face=panelSurface(doc,scene,'x',1,['Material.002'],452);
 const fins=[];
 for(let z=-60;z<=60;z+=5)fins.push(face.line([[z,-24],[z,9]],z===0?2.9:1.45,1.51));
 for(const y of [-24,-7,9])fins.push(face.line([[-61,y],[61,y]],1.87,1.65));
 add('CarTown_Grille',fins,[.357,.398,.447],.72,.27);
 smoothIslands(root,'primary',.89);
}

function jaguar(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 smoothIslands(root,'Paint',.88);
 fitCabin(doc,scene,{dash:185,front:-48,rear:-225,shelf:-305,w:151,y:44,h:77,
  parcel:13,cloth:[.269,.183,.123],seat:[.129,.083,.052]});
 finish(root,'Window',[.026,.046,.067],.16,.12,.53);
 finish(root,'Lens',[.41,.537,.64],.16,.15,.3);
 finish(root,'Chrome',[.447,.498,.554],.26,.73);
 finish(root,'Pinstripe',[.164,.183,.203],.32,.59);
 quadLamps(doc,scene,['Lens'],[101,136],-22,12.3);
 // The thin antenna vanishes near the deck in a side view. Sleeve the
 // foot of the telescoping mast and anchor it through its rubber seal.
 add('CarTown_Antenna',[
  new T.CylinderGeometry(.97,1.46,40,12).translate(-358.76,64,148.24),
  new T.CylinderGeometry(2.69,4.49,5.6,14).translate(-358.76,46.1,148.24),
 ],[.172,.197,.221],.65,.28);
 const sill=[];
 for(const s of [-1,1]){
  const face=panelSurface(doc,scene,'z',s,['Paint','PaintedBlack','Window','Rubber'],135);
  sill.push(face.line([[-259,50],[-226,49],[47,49],[100,49]],2.25,1.2));
 }
 add('CarTown_Sill',sill,[.39,.438,.485],.72,.24);
}

function lada(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 // The original mirror finish also covers the instrument panel, both
 // light clusters and all the glazing. Only tint the passenger windows.
 const pane=doc.createMaterial('CarTown_Window').setBaseColorFactor([.024,.044,.066,.49])
  .setRoughnessFactor(.17).setMetallicFactor(.09).setDoubleSided(true).setAlphaMode('BLEND');
 splitFinish(doc,scene,'steclo',p=>p.y>.048,pane,true);
 rectangularLights(doc,scene,{material:'steclo',center:115,y:-15,r:11,span:27,min:451});
 const tail=panelSurface(doc,scene,'x',-1,['steclo'],470);
 const ribs=[],reverse=[],turns=[];
 for(const s of [-1,1]){
  reverse.push(tail.line([[121*s,-5],[139*s,-5]],9,2));
  turns.push(tail.line([[143*s,-5],[165*s,-5]],10,2));
  for(const y of [-23,-18,-13])ribs.push(tail.line([[92*s,y],[165*s,y]],1.5,2.4));
 }
 add('CarTown_Indicator',turns,[.85,.152,.005],.19,.21);
 add('CarTown_ReversingLamp',reverse,[.411,.509,.618],.33,.23);
 add('CarTown_TailRibs',ribs,[.217,.005,.011],.29,.24);
 splitFinish(doc,scene,'steclo',p=>p.x<-.47,lampCover(doc,true),true);
 splitFinish(doc,scene,'steclo',p=>p.x>.45,lampCover(doc),true);
 finish(root,'CarTown_Pearl',[.022,.027,.032],.65,.04);
 finish(root,'Fari',[.209,.27,.338],.25,.47);
 finish(root,'povorotniki',[.799,.119,.006],.22,.23);
 finish(root,'hrom',[.368,.406,.46],.29,.7);
 smoothIslands(root,'BaseColorCuzov',.85);
}

function renault(doc,scene){
 const root=doc.getRoot(),{add}=detailFrame(doc,scene);
 finish(root,'Window',[.018,.036,.057],.17,.12,.55).setBaseColorTexture(null).setDoubleSided(true);
 splitFinish(doc,scene,'Metal',p=>p.x<-.35,
  doc.createMaterial('CarTown_Exhaust').setBaseColorFactor([.052,.066,.083,1])
   .setRoughnessFactor(.45).setMetallicFactor(.57),true);
 finish(root,'Seats',[.093,.113,.133],.67,.04);
 finish(root,'Interior',[.41,.49,.57],.64,.08);
 finish(root,'CAR_PAINT_GREEN',[.364,.006,.013],.35,.18);
 smoothIslands(root,'CAR_PAINT_BLUE',.86);
 rectangularLights(doc,scene,{material:'Lights',center:116,y:-17,r:12,span:24,min:452});
 splitFinish(doc,scene,'Lights',p=>p.x>.43 && Math.abs(p.z)<.16,
  lampCover(doc).setBaseColorFactor([.26,.365,.48,.79]),true);
 const tail=panelSurface(doc,scene,'x',-1,['Lights'],458);
 const bars=[],turns=[];
 for(const s of [-1,1]){
  turns.push(tail.line([[152*s,32],[177*s,32]],9,1.6));
  for(const y of [10,17,24])bars.push(tail.line([[102*s,y],[177*s,y]],1.65,1.34));
 }
 add('CarTown_Indicator',turns,[.774,.138,.006],.19,.24);
 add('CarTown_TailRibs',bars,[.206,.008,.016],.23,.26);
}

const builders={
 CAR242:ptCruiser,
 CAR248:idea,
 CAR250:escort,
 CAR269:up,
 CAR272:corcel,
 CAR278:city,
 CAR311:monza,
 CAR314:picasso,
 CAR317:punto,
 CAR319:fiesta,
 CAR321:landau,
 CAR328:jaguar,
 CAR330:lada,
 CAR341:renault,
};
export function repairCompact(id,doc,scene){
 builders[id](doc,scene);
}
