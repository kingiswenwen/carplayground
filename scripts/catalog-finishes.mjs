import {fitChironBrakes,fitSpyderPanel,smoothDolphinGlass} from './catalog-details.mjs';
import {EXTMeshoptCompression} from '@gltf-transform/extensions';
import {Accessor, getBounds} from '@gltf-transform/core';
import * as T from 'three';
import {fitCatalogWheels,catalogWheelIds} from './catalog-wheels.mjs';

// Linear RGB. Only named surfaces inspected on each source are changed.
export const refinements = {
 CAR60: 'Fitted ten satin Veyron spokes and softened the body reflections and glass tint.',
 CAR120: 'Fitted five pairs of graphite Challenger spokes and separated the circular lamp reflectors from the black trim.',
 CAR149: 'Fitted swept two-tone Taycan aero blades and separated the lamp covers from the cabin glazing.',
 CAR160: 'Fitted paired swept Seal spokes and smoothed the quarter and door reflections.',
 CAR165: 'Fitted eight Swift spokes with four fasteners, lightened the lens covers and softened the wheel arch reflections.',
 CAR222: 'Fitted seven Camry spokes, separated the grille bars from the body paint and restored distinct front and rear lenses.',
 CAR267: 'Fitted five machined XC60 spokes, balanced the lights and smoothed the side panels and all six window reflections.',
 CAR305: 'Fitted broad five-spoke A3 wheels and adjusted the headlamp covers and window tint.',
 CAR306: 'Fitted ten pairs of machined X7 spokes and adjusted the window, trim and headlamp contrast.',
 CAR333: 'Fitted seven split Velar spokes, toned down the headlights and grille and separated window and roof reflections.',
 CAR147: 'Isolated Valour spokes and brake discs from the tire atlas and separated the front and rear lamp covers.',
 CAR206: 'Restored a reflective tint to CR-V windows and separated the headlight covers.',
 CAR273: 'Separated Spin windows, matched the rear quarter patch to the paint and toned down the grille and headlamps.',
 CAR275: 'Separated the four 405 panes from their seals and softened the headlamp texture.',
 CAR320: 'Restored Focus window reflections and adjusted the headlight and rear lens finishes.',
 CAR339: 'Separated Tiida glazing from the dark lamp covers and adjusted the surrounds.',
 CAR342: 'Matched Logan front and rear glazing and separated headlamp covers from metallic trim.',
 CAR343: 'Replaced the black Twingo window texture with reflective glazing and corrected the blue sill.',
 CAR344: 'Separated Corolla Cross window and trim finishes and brightened the dark lamp covers.',
 CAR345: 'Separated Apollo glazing, restored rear light and indicator colors and matched the trunk patch to the paint.',
 CAR26: 'Fitted forked F-Type wheel faces and brake backing plates, and softened the dark glazing.',
 CAR65: 'Fitted nine swept graphite CCX spokes with a central locking cap.',
 CAR85: 'Rebuilt the MR2 wheel faces with five swept satin spokes and a beveled lip.',
 CAR98: 'Fitted ten ivory Integra spokes with four fasteners and adjusted window tint.',
 CAR99: 'Fitted tapered five-spoke NSX wheel faces with a machined rim.',
 CAR140: 'Rebuilt the GTO wheels with a stepped lip, broad star spokes and yellow center caps.',
 CAR216: 'Fitted wide Prius aero spokes and replaced the bright yellow caliper finish with steel.',
 CAR217: 'Fitted ten slim graphite GR Yaris spokes and red brake calipers.',
 CAR219: 'Fitted six pairs of swept V60 spokes and blue center caps.',
 CAR05: 'Fitted Chiron brake rotors, hubs and calipers behind the original spokes and reduced the splitter glare.',
 CAR56: 'Separated the 918 rear lamp covers and fitted a curved dark insert between them.',
 CAR172: 'Separated Escalade wheels from bright trim and smoothed side reflections.',
 CAR177: 'Separated ES wheels from chrome details, adjusted the grille and softened the side reflections.',
 CAR192: 'Matched the Dolphin windscreen sections and refined headlight and body reflections.',
 CAR218: 'Separated Tiguan windows from the lighting atlas and smoothed the door highlights.',
 CAR223: 'Separated X3 windows from the headlights and refined the alloy rims.',
 CAR232: 'Balanced Blazer wheel, brake and tail lamp materials and smoothed the sides.',
 CAR235: 'Separated A8 headlight covers from the windows and reduced trim glare.',
 CAR01: 'Separated Revuelto spokes from the rotors and smoothed the side reflections.',
 CAR03: 'Restored the GT3 RS rear light strip and separated the alloy wheels, brake discs and rubber.',
 CAR48: 'Reduced mirror glare on the Senna carbon trim and separated the alloy spokes from the tires.',
 CAR178: 'Isolated the four Bronco rim faces and tailgate spare from the black rubber and trim.',
 CAR07: 'Removed duplicate Jesko bonnet-camera hood instances and balanced the wheel and door finishes.',
 CAR21: 'Separated the Cayman headlamp and rear lenses from the tinted cabin glass and smoothed the doors.',
 CAR163: 'Restored the Golf rear lens color, reduced wheel glare and smoothed the quarter panels.',
 CAR09: 'Separated the Corvette graphite spokes from the centre badges and smoothed the doors.',
 CAR10: 'Reduced glare on the AMG GT brake discs and alloy spokes.',
 CAR24: 'Reseated the recessed Emira front wheel cap and softened the side highlights.',
 CAR205: 'Separated the Silverado wheel finish from the dark trim and smoothed the doors.',
 CAR212: 'Restored the G-Class left rear window tint, isolated the rims and smoothed the door panels.',
 CAR340: 'Restored rubber tire shading and reduced metallic glare on the Bonneville glazing.',
 CAR14: 'Restored satin graphite Supra wheels and softened the door reflections.',
 CAR66: 'Balanced the DB11 highlights along the flanks.',
 CAR100: 'Smoothed the S800 door and rear quarter highlights.',
 CAR105: 'Reduced faceting on the M4 doors and wheel arches.',
 CAR143: 'Separated the P1 alloy spokes, brake discs and tire rubber with distinct finishes.',
 CAR181: 'Smoothed the Fiat 500 side reflections while retaining the livery.',
 CAR256: 'Softened the SL door and quarter panel reflections.',
 CAR15: 'Smoothed the GR86 roof and deck reflections without moving panel edges.',
 CAR32: 'Removed the intersecting inner Aventador windshield and smoothed the outer pane.',
 CAR108: 'Smoothed the M6 bonnet highlights while preserving panel creases.',
 CAR201: 'Smoothed the A6 door skins around the handles without moving the door seams.',
 CAR213: 'Smoothed the X-Trail door reflections below the beltline.',
 CAR228: 'Balanced the Elantra side-panel reflections along the factory creases.',
 CAR237: 'Smoothed E39 door highlights and separated the graphite rims from the tires.',
 CAR22: 'Tinted the Artura outer glazing for contrast against pale backgrounds.',
 CAR141: 'Tinted the Roma outer glazing to separate the windows from the cabin.',
 CAR247: 'Balanced the Bravo window and sunroof tint.',
 CAR135: 'Separated the Trans Am roof decal from the underlying paint.',
 CAR239: 'Smoothed the S10 window normals and adjusted the glazing finish.',
 CAR144: 'Isolated the 570S cabin glazing from the lamp lenses and balanced the alloy spoke finish.',
 CAR158: 'Reduced Phantom chrome glare and smoothed the side panels and rear pillars.',
 CAR203: 'Separated RS Q8 windows from headlights and smoothed the door reflections.',
 CAR234: 'Neutralized the A4 Avant window tint and softened the door reflections.',
 CAR236: 'Softened Q3 Sportback door highlights and smoothed the side windows.',
 CAR254: 'Restored transparent 170 S glazing, green wheel paint and smoother door reflections.',
 CAR261: 'Separated 206 windows from headlights and restored fog lamp, rim and brake finishes.',
 CAR274: 'Smoothed Clio Williams side and bonnet highlights and reduced headlight glare.',
 CAR111: 'Straightened the E30 front wheels and brakes together, separated rear lenses and smoothed the side panels.',
 CAR169: 'Corrected Crown wheel camber and fender clearance, toned down alloy glare and lightened headlamp covers.',
 CAR174: 'Separated Range Rover front and rear lenses from the cabin glass and smoothed the door panels.',
 CAR202: 'Separated Q7 front and rear lamp covers from the cabin glass and softened side reflections.',
 CAR224: 'Cleared the 7 Series headlight covers and reduced wheel glare.',
 CAR244: 'Separated Durango lamp covers, tinted the cabin glazing and restored the red rear light strip and separated alloy rims from black trim.',
 CAR265: 'Rebuilt both S-Cross side window sets from the complete panes and removed overlapping inner glass and fitted rear wheel arch liners.',
 CAR266: 'Separated Hilux tail lamps visually from the paint and refined alloy and headlight finishes.',
 CAR233: 'Smoothed the Toro roof reflections while retaining the pressed ribs.',
};

export const repairs = {
 ...refinements,
 CAR30: 'Smoothed the i8 body normals and restored dark glazing in place of opaque white glazing.',
 CAR152: 'Reduced the green tint of the Lancer glass to retain a view of the interior.',
 CAR182: 'Separated the X5 glazing, pearl paint and wheel finishes.',
 CAR214: 'Added fitted game glazing to the open Forester window frames and toned the silver wheels.',
 CAR238: 'Adjusted X1 glass tint and alloy reflections.',
 CAR277: 'Separated Frontier glazing, alloy, rubber and step finishes.',
};

function finish(root,name,rgb,roughness,metalness,alpha=1){
 const material=root.listMaterials().find(m=>m.getName()===name);
 if(!material)throw Error('Missing inspected surface '+name);
 material.setBaseColorFactor([...rgb,alpha]).setRoughnessFactor(roughness).setMetallicFactor(metalness);
 if(alpha<1)material.setAlphaMode('BLEND').setDoubleSided(true);
 return material;
}

// Smooth triangles within each curved panel, without welding across trim seams.
function smoothPanels(root){
 for(const mesh of root.listMeshes())for(const p of mesh.listPrimitives()){
  if(!['Material.002','Material.011','Material.014'].includes(p.getMaterial()?.getName()))continue;
  const pos=p.getAttribute('POSITION'),normal=p.getAttribute('NORMAL');
  const groups=new Map();
  for(let i=0;i<pos.getCount();i++){
   const key=pos.getElement(i,[]).join(',');
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push([i,new T.Vector3().fromArray(normal.getElement(i,[])).normalize()]);
  }
  const limit=Math.cos(Math.PI/5);
  for(const group of groups.values())for(const [i,n] of group){
   const sum=new T.Vector3();
   for(const [,other] of group)if(n.dot(other)>limit)sum.add(other);
   if(sum.lengthSq())normal.setElement(i,sum.normalize().toArray());
  }
 }
}

// CAR214 has a sunroof but lacks the glass between its window pillars. The
// frame measurements below are in the source scene's normalized XYZ coordinates.
function fitForesterGlass(doc,scene){
 const root=doc.getRoot(),{min,max}=getBounds(scene),buffer=root.listBuffers()[0];
 const glass=doc.createMaterial('Forester_window_glass').setDoubleSided(true)
  .setBaseColorFactor([.021,.045,.062,.61]).setAlphaMode('BLEND').setRoughnessFactor(.15).setMetallicFactor(.16);
 const mesh=doc.createMesh('Forester glazing');
 function pane(rows){
  const geometry=new T.BufferGeometry(),points=[],indices=[],width=rows[0].length;
  for(const row of rows)for(const vertex of row)points.push(...vertex.map((x,i)=>min[i]+x*(max[i]-min[i])));
  for(let y=0;y<rows.length-1;y++)for(let x=0;x<width-1;x++){
   const a=y*width+x;
   indices.push(a,a+1,a+width,a+1,a+width+1,a+width);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  const primitive=doc.createPrimitive().setMaterial(glass);
  for(const key of ['position','normal'])primitive.setAttribute(key.toUpperCase(),doc.createAccessor()
   .setType(Accessor.Type.VEC3).setArray(geometry.getAttribute(key).array).setBuffer(buffer));
  primitive.setIndices(doc.createAccessor().setType(Accessor.Type.SCALAR).setArray(new Uint16Array(indices)).setBuffer(buffer));
  mesh.addPrimitive(primitive);geometry.dispose();
 }
 pane([
  [[.321,.611,.154],[.293,.602,.312],[.278,.6,.5],[.293,.602,.688],[.321,.611,.846]],
  [[.369,.726,.18],[.348,.73,.33],[.338,.733,.5],[.348,.73,.67],[.369,.726,.82]],
  [[.427,.831,.207],[.408,.844,.347],[.402,.848,.5],[.408,.844,.653],[.427,.831,.793]],
 ]);
 for(const left of [true,false]){
  const edge=(x,y,z)=>[x,y,left?z:1-z];
  pane([
   [edge(.339,.613,.134),edge(.558,.61,.137),edge(.752,.623,.141),edge(.931,.633,.151)],
   [edge(.389,.736,.158),edge(.558,.738,.155),edge(.744,.74,.16),edge(.9,.74,.167)],
   [edge(.443,.833,.189),edge(.558,.84,.187),edge(.743,.841,.19),edge(.869,.832,.198)],
  ]);
 }
 pane([
  [[.951,.627,.177],[.963,.626,.5],[.951,.627,.823]],
  [[.899,.833,.21],[.914,.845,.5],[.899,.833,.79]],
 ]);
 scene.addChild(doc.createNode('Forester glazing').setMesh(mesh));
}

// The Trans Am decal shares one primitive with the boot stripe. Lift only
// the roof section along world Y, accounting for the quantized node transform.
function separateRoofStripe(root, scene) {
 const {min,max}=getBounds(scene);
 const length=max[0]-min[0];
 let moved=0;
 for(const node of root.listNodes())for(const part of node.getMesh()?.listPrimitives()??[]){
  if(part.getMaterial()?.getName()!=='decals')continue;
  const world=new T.Matrix4().fromArray(node.getWorldMatrix()),local=world.clone().invert();
  const position=part.getAttribute('POSITION');
  for(let i=0;i<position.getCount();i++){
   const v=new T.Vector3().fromArray(position.getElement(i,[])).applyMatrix4(world);
   if(v.y<max[1]-.035*length)continue;
   v.y+=length*.00055;
   position.setElement(i,v.applyMatrix4(local).toArray());
   moved++;
  }
 }
 if(!moved)throw Error('Missing Trans Am roof stripe');
}

// Average adjacent, similarly facing normals without moving panel edges.
function softenPanels(root,material,include){
 for(const mesh of root.listMeshes())for(const part of mesh.listPrimitives()){
  if(part.getMaterial()?.getName()!==material)continue;
  const pos=part.getAttribute('POSITION'),normal=part.getAttribute('NORMAL');
  const normals=Array.from({length:pos.getCount()},(_,i)=>new T.Vector3().fromArray(normal.getElement(i,[])).normalize());
  const links=normals.map(()=>new Set());
  const indices=part.getIndices().getArray();
  for(let i=0;i<indices.length;i+=3){
   for(let j=0;j<3;j++){
    const a=indices[i+j],b=indices[i+(j+1)%3];
    if(normals[a].dot(normals[b])>.87){links[a].add(b);links[b].add(a);}
   }
  }
  let pass=normals;
  for(let step=0;step<6;step++){
   pass=pass.map((v,i)=>{
    if(!links[i].size)return v;
    const sum=v.clone().multiplyScalar(links[i].size);
    for(const j of links[i])sum.add(pass[j]);
    return sum.normalize();
   });
  }
  for(let i=0;i<pass.length;i++){
   if(!include(normals[i],pos.getElement(i,[])))continue;
   normal.setElement(i,pass[i].toArray());
  }
 }
}

// Weight by triangle area so narrow bevels do not dominate broad panels.
function weightNormals(root, material, include=()=>true){
 for(const mesh of root.listMeshes())for(const part of mesh.listPrimitives()){
  if(part.getMode()!==4 || part.getMaterial()?.getName()!==material)continue;
  const pos=part.getAttribute('POSITION'),normal=part.getAttribute('NORMAL');
  const geo=new T.BufferGeometry();
  const xyz=new Float32Array(pos.getCount()*3);
  for(let i=0;i<pos.getCount();i++)xyz.set(pos.getElement(i,[]),i*3);
  geo.setAttribute('position',new T.BufferAttribute(xyz,3));
  geo.setIndex(new T.BufferAttribute(part.getIndices().getArray(),1));
  geo.computeVertexNormals();
  for(let i=0;i<pos.getCount();i++){
   const v=new T.Vector3().fromBufferAttribute(geo.getAttribute('normal'),i);
   if(v.lengthSq() && include(v,part,i))normal.setElement(i,v.toArray());
  }
  geo.dispose();
 }
}

// The SVJ windshield is a closed, very thin shell sharing a primitive with
// four side windows. Its inner face crosses the outer pane along the rim.
// Isolate only the connected pane straddling the centreline, then retain
// the upward faces. The original glass material renders from both sides.
function repairAventadorGlass(root){
 const node=root.listNodes().find(n=>n.getName()==='Object_21');
 const pane=node?.getMesh()?.listPrimitives().find(p=>p.getMaterial()?.getName()==='GLASS');
 if(!pane?.getMaterial().getDoubleSided())throw Error('Missing double-sided SVJ glass');
 const pos=pane.getAttribute('POSITION'),indices=pane.getIndices(),tris=indices.getArray();
 const points=Array.from({length:pos.getCount()},(_,i)=>new T.Vector3().fromArray(pos.getElement(i,[])));
 const links=points.map(()=>new Set()),windshield=new Set();
 for(let i=0;i<tris.length;i+=3){
  const [a,b,c]=tris.subarray(i,i+3);
  links[a].add(b);links[b].add(c);links[c].add(a);
  for(const vertex of [a,b,c])if(Math.abs(points[vertex].x)<.01)windshield.add(vertex);
 }
 for(const i of windshield)for(const j of links[i])windshield.add(j);
 const keep=[],normal=new T.Vector3();
 for(let i=0;i<tris.length;i+=3){
  const [a,b,c]=tris.subarray(i,i+3);
  if(windshield.has(a) && T.Triangle.getNormal(points[a],points[b],points[c],normal).y<.8)continue;
  keep.push(a,b,c);
 }
 if(windshield.size!==66 || keep.length!==221*3)throw Error('Unexpected SVJ windshield topology');
 pane.setIndices(indices.clone().setArray(new tris.constructor(keep)));
 weightNormals(root,'GLASS',(_,part,i)=>part===pane && windshield.has(i));
}

// Fit the shallow door curvature measured on the A6's uninterrupted panels.
// Taper at the arches and sills and leave the recessed handle faces alone.
// These positions are local to the quantized Metallic mesh, on both sides.
function smoothA6Doors(root){
 const {smoothstep}=T.MathUtils;
 for(const mesh of root.listMeshes())for(const part of mesh.listPrimitives()){
  if(part.getMaterial()?.getName()!=='Metallic')continue;
  const pos=part.getAttribute('POSITION'),normal=part.getAttribute('NORMAL');
  for(let i=0;i<pos.getCount();i++){
   const [x,y,z]=pos.getElement(i,[]);
   const v=new T.Vector3().fromArray(normal.getElement(i,[]));
   const blend=smoothstep(Math.abs(v.z),.86,.97)*smoothstep(.55-Math.abs(x),0,.13)
     *smoothstep(Math.abs(z),.345,.365)*smoothstep(y,-.19,-.14)*(1-smoothstep(y,.002,.04));
   if(!blend)continue;
   const target=new T.Vector3(.024*x,1.25*(y+.085),Math.sign(z)).normalize();
   normal.setElement(i,v.lerp(target,blend).normalize().toArray());
  }
 }
}

// Q3 local Z is up. Large triangles run from the handles to the sill.
// Blend the outward normals into a shallow curve over the door skins only.
function smoothQ3Doors(root){
 const {smoothstep}=T.MathUtils;
 for(const mesh of root.listMeshes())for(const part of mesh.listPrimitives()){
  if(part.getMaterial()?.getName()!=='Carpaint_Pearl_Orange')continue;
  const pos=part.getAttribute('POSITION'),normal=part.getAttribute('NORMAL');
  for(let i=0;i<pos.getCount();i++){
   const [x,y,z]=pos.getElement(i,[]);
   const v=new T.Vector3().fromArray(normal.getElement(i,[]));
   const blend=smoothstep(v.y*Math.sign(y),.86,.96)*smoothstep(Math.abs(y),.376,.397)
    *(1-smoothstep(Math.abs(x),.36,.47))*smoothstep(z,-.25,-.2)*(1-smoothstep(z,-.012,.027));
   if(!blend)continue;
   const target=new T.Vector3(-.06*x,Math.sign(y),1.06*(z+.105)).normalize();
   normal.setElement(i,v.lerp(target,blend).normalize().toArray());
  }
 }
}

// The E39 has sparse triangles between the handles and side mouldings.
// Fit the measured door curve in local coordinates (Y points down) and
// blend into the original normals at the arches and recessed handle edges.
function smoothE39Doors(root){
 const {smoothstep}=T.MathUtils;
 const panel=root.listMeshes().find(m=>m.getName()==='Object_33_body_0')?.listPrimitives()[0];
 if(panel?.getMaterial()?.getName()!=='body')throw Error('Missing E39 body shell');
 const pos=panel.getAttribute('POSITION'),normal=panel.getAttribute('NORMAL');
 for(let i=0;i<pos.getCount();i++){
  const [x,y,z]=pos.getElement(i,[]);
  const v=new T.Vector3().fromArray(normal.getElement(i,[]));
  const blend=smoothstep(Math.abs(v.x),.9,.975)*smoothstep(Math.abs(x),.385,.396)
   *smoothstep(.54-Math.abs(z),0,.13)*smoothstep(y,-.01,.025)*(1-smoothstep(y,.18,.215));
  if(!blend)continue;
  const target=new T.Vector3(Math.sign(x),2.05*(y-.09),.045*z).normalize();
  normal.setElement(i,v.lerp(target,blend).normalize().toArray());
 }
}

// Both models reuse the wheel material for trim. Only the four wheel
// meshes should receive the alloy finish.
function separateRims(doc,pattern,source){
 const rims=doc.getRoot().listMeshes().filter(m=>pattern.test(m.getName()))
  .flatMap(m=>m.listPrimitives()).filter(p=>p.getMaterial()?.getName()===source);
 if(rims.length!==4)throw Error('Unexpected rim set: '+source);
 const alloy=doc.createMaterial('CarTown_Graphite').setBaseColorFactor([.095,.109,.13,1])
  .setMetallicFactor(.73).setRoughnessFactor(.29);
 for(const rim of rims)rim.setMaterial(alloy);
}

// The C8's four instances share one rim mesh. Keep the original textured
// centre badges, separating only the black swatch used by the spokes.
function separateCorvetteSpokes(doc){
 const wheel=doc.getRoot().listMeshes().find(m=>m.getName()==='Front Right Wheel_Rim_0');
 const rim=wheel?.listPrimitives().find(p=>p.getMaterial()?.getName()==='material');
 if(!rim)throw Error('Missing Corvette rim');
 const uv=rim.getAttribute('TEXCOORD_0'),index=rim.getIndices(),indices=index.getArray();
 const spokes=[],badges=[];
 for(let i=0;i<indices.length;i+=3){
  const triangle=indices.subarray(i,i+3);
  const dark=triangle.filter(j=>{
   const [u,v]=uv.getElement(j,[]);
   return u>.7 && v>.38;
  });
  if(dark.length===3)spokes.push(...triangle);
  else if(!dark.length)badges.push(...triangle);
  else throw Error('Unexpected Corvette rim UV seam');
 }
 if(badges.length!==96 || !spokes.length)throw Error('Unexpected Corvette rim atlas');
 const alloy=doc.createMaterial('CarTown_Graphite').setBaseColorFactor([.105,.122,.145,1])
  .setMetallicFactor(.72).setRoughnessFactor(.28);
 const face=rim.clone().setMaterial(alloy);
 face.setIndices(index.clone().setArray(new indices.constructor(spokes)));
 rim.setIndices(index.clone().setArray(new indices.constructor(badges)));
 wheel.addPrimitive(face);
}

// The Emira's right front cap sits behind the brake disc. The bezel and
// badge use separate UV islands. Move both to match the opposite cap, allowing
// for the offset of the wheel pair from the source mesh origin.
function alignEmiraCap(root){
 const wheel=root.listNodes().find(n=>n.getName()==='Object_53')?.getMesh();
 const part=wheel?.listPrimitives().find(p=>p.getMaterial()?.getName()==='Wheel02lr0091Mtl');
 if(!part)throw Error('Missing Emira wheel assembly');
 const pos=part.getAttribute('POSITION'),cap=[];
 for(let i=0;i<pos.getCount();i++){
  const [x,y,z]=pos.getElement(i,[]);
  if(Math.abs(x-.4901)<.002 && Math.hypot(y-.78973,z)<.02)cap.push(i);
 }
 if(cap.length!==74)throw Error('Unexpected Emira wheel cap');
 for(const i of cap){
  const [x,y,z]=pos.getElement(i,[]);
  pos.setElement(i,[x+.0475,y,z+.00165]);
 }
}

// The Jesko source contains a second copy of the hood for a bonnet camera.
// Remove only instances whose mesh and transform match the visible hood.
function removeJeskoHoodCopies(root){
 const nodes=root.listNodes();
 const copies=nodes.filter(n=>n.getMesh() && n.getName().startsWith('jesko:LOD_A_BONNETCAM_HOOD_'));
 if(copies.length!==3)throw Error('Unexpected Jesko bonnet camera layout');
 for(const copy of copies){
  const original=nodes.find(n=>n.getName()===copy.getName().replace('BONNETCAM_',''));
  if(original?.getMesh()!==copy.getMesh() ||
     !new T.Matrix4().fromArray(original.getWorldMatrix()).equals(new T.Matrix4().fromArray(copy.getWorldMatrix())))
   throw Error('Jesko hood instances no longer match');
  copy.dispose();
 }
}

// The Cayman shares one tinted window material across the cabin and both
// sets of lights. Separate only complete lens triangles in local mesh space.
function separateCaymanLenses(doc){
 const mesh=doc.getRoot().listMeshes().find(m=>m.getName().startsWith('Window_Geo_lodA_Porsche_718CaymanGT4_2020Window_'));
 const pane=mesh?.listPrimitives().find(p=>p.getMaterial()?.getName()==='Porsche_718CaymanGT4_2020Window_Material');
 if(!pane)throw Error('Missing Cayman outer glass');
 const pos=pane.getAttribute('POSITION'),index=pane.getIndices(),indices=index.getArray();
 const groups={window:[],front:[],tail:[]};
 function region(i){
  const [x,y,z]=pos.getElement(i,[]);
  if(z>.65)return 'front';
  if(z<-.7 && y<.03 && Math.abs(x)>.22)return 'tail';
  return 'window';
 }
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2],key=region(a);
  if(region(b)!==key || region(c)!==key)throw Error('Unexpected Cayman lens boundary');
  groups[key].push(a,b,c);
 }
 const subset=values=>index.clone().setArray(new indices.constructor(values));
 for(const [key,name,color] of [
  ['front','CarTown_ClearLens',[.72,.82,.94,.19]],
  ['tail','CarTown_RedLens',[.43,.006,.014,.61]],
 ]){
  if(!groups[key].length)throw Error('Missing Cayman lens: '+key);
  const lens=pane.getMaterial().clone().setName(name).setBaseColorFactor(color)
   .setRoughnessFactor(.18).setMetallicFactor(.08);
  mesh.addPrimitive(pane.clone().setMaterial(lens).setIndices(subset(groups[key])));
 }
 pane.setIndices(subset(groups.window));
}

// The Bronco rims, rubber and body trim share a single black material.
// Work in the source scene, in units of overall length. The spare faces
// backwards, so its face lies in XY rather than the road wheels' YZ plane.
function separateBroncoRims(doc,scene){
 const root=doc.getRoot(),{min,max}=getBounds(scene);
 const center=new T.Vector3().fromArray(min).lerp(new T.Vector3().fromArray(max),.5);
 const alloy=doc.createMaterial('CarTown_Graphite').setBaseColorFactor([.084,.098,.117,1])
  .setMetallicFactor(.68).setRoughnessFactor(.32);
 for(const node of root.listNodes()){
  const mesh=node.getMesh();
  for(const part of mesh?.listPrimitives()??[]){
   if(part.getMaterial()?.getName()!=='021_Ford_Bronco_Wildtrak_black')continue;
   const world=new T.Matrix4().fromArray(node.getWorldMatrix());
   const pos=part.getAttribute('POSITION'),v=new T.Vector3();
   const face=Array.from({length:pos.getCount()},(_,i)=>{
    v.fromArray(pos.getElement(i,[])).applyMatrix4(world).sub(center).divideScalar(max[2]-min[2]);
    if(v.z<-.47)return Math.hypot(v.x,v.y-.0328)<.0502;
    if(Math.abs(v.x)<.178)return false;
    const front=v.z>0;
    return Math.hypot(v.z-(front ? .3402 : -.2814),v.y+(front ? .1099 : .1035))<.0502;
   });
   const index=part.getIndices(),tri=index.getArray(),rims=[],trim=[];
   for(let i=0;i<tri.length;i+=3){
    const a=tri[i],b=tri[i+1],c=tri[i+2];
    (face[a]&&face[b]&&face[c]?rims:trim).push(a,b,c);
   }
   if(!rims.length)continue;
   // Keep the shared vertex attributes, but release the old unsplit index buffer.
   const rimIndices=index.clone().setArray(new tri.constructor(rims));
   mesh.addPrimitive(part.clone().setMaterial(alloy).setIndices(rimIndices));
   part.setIndices(index.clone().setArray(new tri.constructor(trim)));
   if(index.listParents().length===1)index.dispose();
  }
 }
}

// Classify in scene coordinates relative to the car length. Only split
// along measured gaps, never through a triangle or across a shared edge.
function splitFinish(doc,scene,name,select,material,wholeParts=false,minArea=0){
 const {min,max}=getBounds(scene);
 const center=new T.Vector3().fromArray(min).lerp(new T.Vector3().fromArray(max),.5);
 const length=Math.max(max[0]-min[0],max[2]-min[2]);
 let selectedCount=0,originalCount=0;
 for(const node of doc.getRoot().listNodes()){
  const mesh=node.getMesh();
  for(const part of mesh?.listPrimitives()??[]){
   if(part.getMaterial()?.getName()!==name)continue;
   const world=new T.Matrix4().fromArray(node.getWorldMatrix());
   const pos=part.getAttribute('POSITION');
   const point=i=>new T.Vector3().fromArray(pos.getElement(i,[])).applyMatrix4(world).sub(center).divideScalar(length);
   const chosen=Array.from({length:pos.getCount()},(_,i)=>select(point(i)));
   const index=part.getIndices(),tri=index.getArray(),selected=[],original=[];
   if(wholeParts || minArea){
    // A selection box can cross unrelated trim. Exclude the entire
    // connected component if any of its vertices lie outside the box.
    const links=chosen.map(()=>[]);
    for(let i=0;i<tri.length;i+=3){
     const [a,b,c]=tri.subarray(i,i+3);
     links[a].push(b,c);links[b].push(a,c);links[c].push(a,b);
    }
    const pending=[];
    for(let i=0;i<chosen.length;i++)if(!chosen[i])pending.push(i);
    while(pending.length){
     for(const j of links[pending.pop()])if(chosen[j]){chosen[j]=false;pending.push(j);}
    }
    // Thin seals can share both a texture and a bounding box with a pane.
    // Accumulate each triangle once in units of squared car length.
    if(minArea){
     const area=new Float64Array(pos.getCount()),seen=new Set();
     for(let i=0;i<tri.length;i+=3){
      const a=tri[i];
      if(chosen[a])area[a]+=new T.Triangle(point(a),point(tri[i+1]),point(tri[i+2])).getArea();
     }
     for(const start of tri){
      if(!chosen[start] || seen.has(start))continue;
      const group=new Set([start]);
      let total=0;
      for(const i of group){
       seen.add(i);
       total+=area[i];
       for(const j of links[i])group.add(j);
      }
      if(total<minArea)for(const i of group)chosen[i]=false;
     }
    }
   }
   for(let i=0;i<tri.length;i+=3){
    const a=tri[i],b=tri[i+1],c=tri[i+2];
    if(chosen[a]!==chosen[b] || chosen[a]!==chosen[c])throw Error('Unexpected material boundary: '+name);
    (chosen[a]?selected:original).push(a,b,c);
   }
   selectedCount+=selected.length;
   originalCount+=original.length;
   if(!selected.length)continue;
   if(!original.length){part.setMaterial(material);continue;}
   const subset=values=>index.clone().setArray(new tri.constructor(values));
   mesh.addPrimitive(part.clone().setMaterial(material).setIndices(subset(selected)));
   part.setIndices(subset(original));
   if(index.listParents().length===1)index.dispose();
  }
 }
 if(!selectedCount || !originalCount)throw Error('Missing material region: '+name);
}

// The cabin and lamps share a material on these exports. Leave the
// original texture and transmission properties on the lamp covers.
function separateWindows(doc,scene,name,isWindow,opacity,wholeParts=false,minArea=0){
 const glass=doc.createMaterial('CarTown_Window').setDoubleSided(true).setAlphaMode('BLEND')
  .setBaseColorFactor([.022,.047,.075,opacity]).setRoughnessFactor(.18).setMetallicFactor(.09);
 splitFinish(doc,scene,name,isWindow,glass,wholeParts,minArea);
 return glass;
}

// All four E30 components pivot about the hub. Leave the rear axle
// and the nested logo transforms alone.
function straightenE30(root){
 const front=root.listNodes().filter(node=>
  /^(BMW_E30_M3_(RIM|TIRE)|Brake_disc|Brembo_Calipers)(\.002)?_\d+$/.test(node.getName())
  && node.getTranslation()[2]>1);
 if(front.length!==8)throw Error('Unexpected E30 front axle');
 for(const node of front)node.setRotation([0,0,0,1]);
}

// The Crown export stores the centre caps/rims and tires/brakes in
// separate sibling groups, in centimetres. Move both halves together.
function setCrownStance(root){
 const groups=root.listNodes().filter(node=>/^(s210_wheel_18x8(\.00[123])?|Object_4\.00[1-4])$/.test(node.getName()));
 if(groups.length!==8)throw Error('Unexpected Crown wheel assembly');
 for(const node of groups){
  const [x,y,z]=node.getTranslation();
  node.setTranslation([x,y-7,z]).setRotation([-Math.SQRT1_2,0,0,Math.SQRT1_2]);
 }
}

// The S-Cross has closed, overlapping glazing shells. One side also
// lacks the upper rear door pane. Local X=0 bisects the side window mesh.
function rebuildSCrossGlass(doc){
 const root=doc.getRoot(),name='glass_darkB.001';
 const glass=finish(root,name,[.024,.049,.071],.2,.09,.63);
 glass.setExtension('KHR_materials_clearcoat',null);
 for(const [nodeName,axis,sign] of [['Object_114','x',1],['Object_162','z',1],['Object_172','z',-1]]){
  const node=root.listNodes().find(n=>n.getName()===nodeName);
  const part=node?.getMesh()?.listPrimitives().find(p=>p.getMaterial()===glass);
  if(!part)throw Error('Missing S-Cross window '+nodeName);
  const pos=part.getAttribute('POSITION'),index=part.getIndices(),tri=index.getArray();
  const vertices=Array.from({length:pos.getCount()},(_,i)=>new T.Vector3().fromArray(pos.getElement(i,[])));
  const outer=[],face=new T.Vector3();
  for(let i=0;i<tri.length;i+=3){
   const a=tri[i],b=tri[i+1],c=tri[i+2];
   if(axis==='x' && vertices[a].x<0)continue;
   T.Triangle.getNormal(vertices[a],vertices[b],vertices[c],face);
   if(face[axis]*sign>.4)outer.push(a,b,c);
  }
  if(!outer.length)throw Error('Missing outer pane '+nodeName);
  index.setArray(new tri.constructor(outer));
  if(axis==='x'){
   const mirror=doc.createNode('CarTown_MirroredWindows').setMesh(node.getMesh())
    .setTranslation(node.getTranslation()).setRotation(node.getRotation());
   const [x,y,z]=node.getScale();
   node.getParentNode().addChild(mirror.setScale([-x,y,z]));
  }
 }
 weightNormals(root,name);
}

// A curved liner behind each rear tire closes the view through the
// opposite arch. Coordinates are relative to the unrotated S-Cross body.
function fitSCrossLiners(doc,scene){
 const {min,max}=getBounds(scene),length=max[0]-min[0];
 const center=new T.Vector3(...min).lerp(new T.Vector3(...max),.5);
 const positions=[],indices=[],segments=24;
 for(const side of [-1,1]){
  const hub=positions.length/3;
  const vertex=(x,y,z)=>positions.push(center.x+x*length,center.y+y*length,center.z+side*z*length);
  const axle=side>0?-.325:-.32;
  vertex(axle,-.132,.132);
  for(let i=0;i<=segments;i++){
   const angle=(Math.PI+.24)*i/segments,x=axle+.103*Math.cos(angle),y=-.132+.1*Math.sin(angle);
   vertex(x,y,.132);vertex(x,y,.205);
   if(!i)continue;
   const a=hub+2*i-1;
   indices.push(hub,a,a+2,a,a+1,a+2,a+1,a+3,a+2);
  }
 }
 const buffer=doc.getRoot().listBuffers()[0];
 const liner=doc.createMaterial('CarTown_WheelWell').setDoubleSided(true)
  .setBaseColorFactor([.009,.013,.019,1]).setRoughnessFactor(.92).setMetallicFactor(0);
 const part=doc.createPrimitive().setMaterial(liner)
  .setAttribute('POSITION',doc.createAccessor().setType(Accessor.Type.VEC3).setArray(new Float32Array(positions)).setBuffer(buffer))
  .setIndices(doc.createAccessor().setType(Accessor.Type.SCALAR).setArray(new Uint16Array(indices)).setBuffer(buffer));
 scene.addChild(doc.createNode('Rear arch liners').setMesh(doc.createMesh().addPrimitive(part)));
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 part.setAttribute('NORMAL',doc.createAccessor().setType(Accessor.Type.VEC3)
  .setArray(geometry.getAttribute('normal').array).setBuffer(buffer));
 geometry.dispose();
}

function lampCover(doc,red=false){
 return doc.createMaterial(red?'CarTown_RedLens':'CarTown_ClearLens')
  .setBaseColorFactor(red?[.49,.006,.013,.76]:[.42,.57,.72,.29])
  .setAlphaMode('BLEND').setDoubleSided(true).setMetallicFactor(.12).setRoughnessFactor(.17);
}

// The XC60 has a sharp zigzag in the middle of both rear door windows.
// Fit one shallow curve across the six side panes, leaving the seals,
// pillars, mirrors and windscreen on the original material.
function smoothXC60Windows(doc,scene){
 const glass=separateWindows(doc,scene,'BlackGlass',
  p=>p.x>-.35 && p.x<.14 && p.y>.052 && Math.abs(p.z)>.12,.91,true,.005);
 glass.setRoughnessFactor(.225);
 const {min,max}=getBounds(scene),center=new T.Vector3(...min).lerp(new T.Vector3(...max),.5);
 for(const node of doc.getRoot().listNodes())for(const part of node.getMesh()?.listPrimitives()??[]){
  if(part.getMaterial()!==glass)continue;
  const world=new T.Matrix4().fromArray(node.getWorldMatrix());
  const toWorld=new T.Matrix3().getNormalMatrix(world),toLocal=toWorld.clone().invert();
  const pos=part.getAttribute('POSITION'),normal=part.getAttribute('NORMAL');
  for(const i of new Set(part.getIndices().getArray())){
   const {x,y,z}=new T.Vector3(...pos.getElement(i,[])).applyMatrix4(world).sub(center).divideScalar(max[0]-min[0]);
   const target=new T.Vector3(.27*(x+.075),.24+1.95*y,Math.sign(z));
   const original=new T.Vector3(...normal.getElement(i,[])).applyMatrix3(toWorld);
   if(original.dot(target)<0)target.negate();
   normal.setElement(i,target.applyMatrix3(toLocal).normalize().toArray());
  }
 }
}

export function repairSurfaces(id,doc,scene){
 const root=doc.getRoot();
 if(catalogWheelIds.includes(id))fitCatalogWheels(id,doc);
 switch(id){
  case 'CAR60':
   finish(root,'M_Glass_Hitam',[.021,.044,.071],.19,.09,.88);
   finish(root,'M_Black_Metallic',[.019,.023,.032],.25,.49);
   weightNormals(root,'M_Metalic_Orange',n=>Math.abs(n.z)>.87);
   break;
  case 'CAR120':
   finish(root,'Material.001',[.022,.046,.076],.19,.09,.91);
   // The four headlight bowls share a black finish with the window trim and exhausts.
   splitFinish(doc,scene,'Chrom',p=>p.x>.437 && p.y>-.024 && Math.abs(p.z)>.09,
    doc.createMaterial('CarTown_Reflector').setBaseColorFactor([.36,.412,.48,1])
     .setMetallicFactor(.71).setRoughnessFactor(.26).setDoubleSided(true),true);
   finish(root,'Glace',[.35,.457,.57],.18,.11,.29);
   finish(root,'Material.003',[.36,.42,.48],.24,.62).setEmissiveFactor([.025,.03,.035]);
   finish(root,'Material.006',[.4,.006,.013],.26,.21).setEmissiveFactor([.038,.002,.001]);
   finish(root,'CarTown_Brake',[.45,.014,.008],.32,.34);
   break;
  case 'CAR149':
   splitFinish(doc,scene,'generic_windows_2',p=>p.x>.365,lampCover(doc),true);
   splitFinish(doc,scene,'generic_windows_2',p=>p.x<-.37 && p.y<.05,lampCover(doc,true),true);
   finish(root,'generic_windows_2',[.37,.504,.635],.17,.08,.91);
   finish(root,'CarTown_Brake',[.49,.019,.009],.32,.38);
   break;
  case 'CAR160':
  case 'CAR267':
  case 'CAR306':
   if(id!=='CAR267')finish(root,'BlackGlass',[.022,.043,.069],.19,.09,.93);
   finish(root,'Headlight',[.294,.382,.46],.22,.44).setEmissiveFactor([.03,.042,.053]);
   finish(root,'Tail',[.39,.007,.014],.22,.18);
   weightNormals(root,'Paint',n=>Math.abs(n.z)>.86);
   softenPanels(root,'Paint',n=>Math.abs(n.z)>.87);
   if(id==='CAR267')smoothXC60Windows(doc,scene);
   if(id==='CAR160')finish(root,'CarTown_Brake',[.23,.245,.27],.39,.61);
   break;
  case 'CAR165': {
   const prefix='M_2022_Suzuki_Swift_';
   finish(root,prefix+'SWIFT_Z_EX_LIGHTS_HEADLIGHT_GLASS_MAT',[.264,.34,.416],.19,.11,.29);
   finish(root,prefix+'SWIFT_Z_EX_LIGHTS_WHITE_BULB_MAT',[.46,.52,.58],.26,.53);
   finish(root,'CarTown_Honey',[.095,.108,.13],.39,.59);
   weightNormals(root,prefix+'Pearl_Ablaze_Red',n=>Math.abs(n.z)>.85);
   softenPanels(root,prefix+'Pearl_Ablaze_Red',n=>Math.abs(n.z)>.87);
   break;
  }
  case 'CAR222':
   // Keep the adjacent bumper painted. Only the loose grille components
   // between the two headlights fit completely within this recess.
   splitFinish(doc,scene,'CAMRY',p=>p.x>.444 && p.y>-.041 && p.y<.004 && Math.abs(p.z)<.097,
    doc.createMaterial('CarTown_Grille').setBaseColorFactor([.288,.327,.369,1])
     .setMetallicFactor(.74).setRoughnessFactor(.26).setDoubleSided(true),true);
   splitFinish(doc,scene,'vidrios',p=>p.x>.36,lampCover(doc),true);
   splitFinish(doc,scene,'vidrios',p=>p.x<-.4 && p.y<.052,lampCover(doc,true),true);
   finish(root,'CarTown_Brake',[.14,.155,.175],.43,.57);
   break;
  case 'CAR305':
   finish(root,'Material__298',[.29,.364,.439],.18,.12,.31);
   for(const name of ['Material__363','Material__440'])finish(root,name,[.021,.042,.068],.19,.09,.75);
   finish(root,'CarTown_Brake',[.17,.178,.2],.39,.56);
   weightNormals(root,'paint',n=>Math.abs(n.z)>.87);
   break;
  case 'CAR333': {
   const prefix='MeshesrangeRoverVelarobject';
   finish(root,prefix+'0031Mtl',[.022,.046,.074],.18,.09,.94);
   finish(root,prefix+'0021Mtl',[.008,.012,.019],.27,.24);
   finish(root,prefix+'0041Mtl',[.335,.41,.493],.21,.35).setEmissiveFactor([.018,.023,.027]);
   splitFinish(doc,scene,prefix+'0081Mtl',p=>p.x>.44 && p.y>-.01 && Math.abs(p.z)<.101,
    doc.createMaterial('CarTown_Grille').setBaseColorFactor([.167,.186,.208,1])
     .setMetallicFactor(.66).setRoughnessFactor(.31).setDoubleSided(true),true);
   finish(root,prefix+'0071Mtl',[.35,.006,.011],.19,.16);
   weightNormals(root,prefix+'0001Mtl',n=>Math.abs(n.z)>.87);
   break;
  }
  case 'CAR147': {
   const prefix='aAstonMartin_Valour_2024',wheel=prefix+'_Wheel1A_3D_3DWheel1A_Material1';
   // The front and rear axles have different centres in the source frame.
   const radius=p=>p.z>0?Math.hypot(p.z-.2905,p.y+.061):Math.hypot(p.z+.298,p.y+.058);
   splitFinish(doc,scene,wheel,p=>Math.abs(p.x)>.188 && radius(p)<.064,
    doc.createMaterial('CarTown_Graphite').setBaseColorFactor([.203,.227,.263,1])
     .setMetallicFactor(.72).setRoughnessFactor(.29).setDoubleSided(true),true);
   splitFinish(doc,scene,wheel,p=>Math.abs(p.x)>.175 && Math.abs(p.x)<.191 && radius(p)<.048,
    doc.createMaterial('CarTown_Rotor').setBaseColorFactor([.15,.165,.188,1])
     .setMetallicFactor(.56).setRoughnessFactor(.46).setDoubleSided(true),true);
   splitFinish(doc,scene,prefix+'Window_Material1',p=>p.z>.41,lampCover(doc),true);
   splitFinish(doc,scene,prefix+'Window_Material1',p=>p.z<-.42 && Math.abs(p.x)>.1,lampCover(doc,true),true);
   break;
  }
  case 'CAR206':
   finish(root,'winshield',[.021,.04,.066],.19,.085,.94);
   splitFinish(doc,scene,'GlassClear',p=>p.z>.36,lampCover(doc),true);
   finish(root,'chromeRim.Turbo',[.26,.29,.325],.29,.72);
   break;
  case 'CAR273': {
   const glass=separateWindows(doc,scene,'Color_0095',p=>p.y>.06,.72,true);
   splitFinish(doc,scene,'Color_0099',p=>p.x<-.42 && p.y>.07 && Math.abs(p.z)<.125,glass,true);
   // The left rear door patch was exported as white trim. Share the
   // original paint so it will also follow the selected body colour.
   splitFinish(doc,scene,'Material',p=>p.x<-.29 && p.y>.04 && p.y<.08 && p.z>.16,
    root.listMaterials().find(m=>m.getName()==='Color_D20'),true);
   finish(root,'Material',[.072,.084,.105],.36,.41);
   // The source has no liner behind the rear lights. Dark privacy glass
   // keeps their red backs from showing through the rear side windows.
   finish(root,'0137_Black',[.019,.037,.059],.19,.09,.96);
   for(const name of ['Translucent_Glass_Block_Light','Translucent_Glass_Block_Light5','Translucent_Resin_Crush_Gray4'])
    finish(root,name,[.16,.209,.26],.26,.51);
   finish(root,'Metal_Corrogated_Shiny2',[.14,.163,.193],.3,.68);
   weightNormals(root,'Color_D20',n=>Math.abs(n.z)>.88);
   break;
  }
  case 'CAR275':
   separateWindows(doc,scene,'1994_405_Plastic',p=>p.y>.035,.7,true,.02);
   finish(root,'1994_405_Light',[.54,.62,.72],.23,.36).setEmissiveFactor([.084,.097,.11]);
   break;
  case 'CAR320':
   finish(root,'darkgray',[.019,.038,.063],.18,.09,.96);
   finish(root,'default',[.257,.32,.405],.23,.42);
   finish(root,'material',[.39,.008,.014],.22,.22);
   weightNormals(root,'bluteal',n=>Math.abs(n.z)>.89);
   break;
  case 'CAR339':
   separateWindows(doc,scene,'phong1',p=>p.y>.025 && p.x<.28,.72,true,.0006);
   splitFinish(doc,scene,'phong1',p=>p.x>.33,lampCover(doc),true);
   finish(root,'surr_glass',[.008,.013,.021],.32,.13);
   finish(root,'red_glass',[.42,.004,.008],.21,.15,.74);
   break;
  case 'CAR342':
   for(const name of ['material_11','stTon'])finish(root,name,[.024,.048,.074],.2,.09,.74);
   splitFinish(doc,scene,'material_7',p=>p.x>.34,lampCover(doc),true);
   finish(root,'hrom',[.38,.42,.48],.26,.73);
   finish(root,'fari',[.32,.395,.461],.22,.45);
   weightNormals(root,'kuzov',n=>Math.abs(n.z)>.88);
   break;
  case 'CAR343':
   finish(root,'object_11',[.023,.047,.078],.18,.09,.67).setBaseColorTexture(null);
   finish(root,'object_17',[.025,.034,.046],.5,.13);
   weightNormals(root,'object_15',n=>Math.abs(n.z)>.9);
   break;
  case 'CAR344': {
   const prefix='2020_Toyota_Corolla_Cross_';
   finish(root,prefix+'Windows',[.022,.042,.07],.18,.09,.95);
   finish(root,prefix+'WindowsTrims',[.009,.014,.02],.33,.13);
   finish(root,prefix+'HeadLightsGlass',[.32,.438,.57],.17,.13,.33);
   finish(root,prefix+'BrakeLightsGlass',[.415,.009,.012],.19,.11,.44);
   finish(root,prefix+'Rims1',[.265,.293,.323],.3,.71);
   break;
  }
  case 'CAR345':
   separateWindows(doc,scene,'black__spec',p=>p.y>.04,.68,true,.004);
   splitFinish(doc,scene,'som__spec',p=>p.x<-.478 && Math.abs(p.z)>.096 && Math.abs(p.z)<.12,
    lampCover(doc),true);
   splitFinish(doc,scene,'som__spec',p=>p.x<-.45,lampCover(doc,true),true);
   for(const mesh of root.listMeshes())for(const part of mesh.listPrimitives()){
    if(part.getMaterial()?.getName()==='apollo__spec')
     part.setMaterial(root.listMaterials().find(m=>m.getName()==='corzinha__prim_spec'));
   }
   finish(root,'farois__spec',[.75,.23,.025],.25,.2);
   for(const name of ['vehiclelights128__spec_FL','vehiclelights128__spec_FR'])
    finish(root,name,[.36,.435,.505],.24,.41);
   break;
  case 'CAR05':
   fitChironBrakes(doc,scene);
   finish(root,'Rin1Mtl',[.088,.103,.14],.3,.76);
   finish(root,'Meshpart5Mtl',[.009,.018,.038],.3,.42);
   break;
  case 'CAR56':
   fitSpyderPanel(doc,scene);
   splitFinish(doc,scene,'P918_bump_rear_ok.001',p=>p.z<-.38,lampCover(doc,true));
   finish(root,'P918_gril.0',[.012,.017,.024],.48,.36);
   break;
  case 'CAR172':
   splitFinish(doc,scene,'chrome',p=>Math.abs(p.x)>.16 &&
    Math.hypot(Math.abs(p.z-.031)-.285,p.y+.105)<.057,
    doc.createMaterial('CarTown_Graphite').setBaseColorFactor([.165,.185,.216,1])
     .setMetallicFactor(.72).setRoughnessFactor(.3).setDoubleSided(true),true);
   finish(root,'chrome',[.35,.39,.44],.27,.77);
   weightNormals(root,'car_body',n=>Math.abs(n.x)>.89);
   break;
  case 'CAR177':
   splitFinish(doc,scene,'ChromeRl1Mtl',p=>Math.abs(p.x)>.168 &&
    Math.hypot(Math.abs(p.z-.009)-.287,p.y+.075)<.053,
    doc.createMaterial('CarTown_Graphite').setBaseColorFactor([.152,.173,.211,1])
     .setMetallicFactor(.72).setRoughnessFactor(.31).setDoubleSided(true),true);
   splitFinish(doc,scene,'Part1Mtl',p=>p.z>.43 && p.y>-.105 && p.y<.031 && Math.abs(p.x)<.124,
    doc.createMaterial('CarTown_Grille').setBaseColorFactor([.035,.043,.054,1])
     .setMetallicFactor(.59).setRoughnessFactor(.35).setDoubleSided(true),true);
   finish(root,'Steelie1Mtl',[.127,.143,.161],.4,.65);
   weightNormals(root,'Meshpart1Mtl',n=>Math.abs(n.x)>.87);
   break;
  case 'CAR192':
   finish(root,'Headlight',[.178,.244,.32],.21,.39);
   finish(root,'Piano',[.014,.033,.065],.18,.19);
   smoothDolphinGlass(doc,scene);
   weightNormals(root,'Paint',n=>Math.abs(n.z)>.87);
   break;
  case 'CAR218':
   separateWindows(doc,scene,'Index_0_2',p=>p.y>.048 && Math.abs(p.x)<.18,.66,true);
   weightNormals(root,'Paint_Color',n=>Math.abs(n.x)>.89);
   break;
  case 'CAR223':
   splitFinish(doc,scene,'Carro_Vidros',p=>p.y<.033 && p.z>.34,lampCover(doc));
   finish(root,'Carro_Vidros',[.017,.039,.065],.19,.09,.56);
   finish(root,'Carro_Roda',[.205,.228,.262],.29,.72);
   break;
  case 'CAR232':
   finish(root,'B4W_aluminiumbrushed',[.2,.227,.263],.29,.71);
   finish(root,'B4W_brushedmetal__discbrake',[.165,.184,.213],.45,.6);
   finish(root,'RED_GLASS',[.34,.006,.014],.19,.14,.66);
   weightNormals(root,'B4W_carpaint',n=>Math.abs(n.x)>.9);
   break;
  case 'CAR235':
   splitFinish(doc,scene,'Translucent',p=>p.x>.39,lampCover(doc));
   finish(root,'Translucent',[.016,.033,.055],.18,.08,.74);
   finish(root,'Meshpart9Mtl',[.364,.398,.431],.26,.76);
   weightNormals(root,'Meshpart17Mtl',n=>Math.abs(n.z)>.9);
   break;
  case 'CAR01':
   finish(root,'material',[.108,.123,.147],.27,.76);
   finish(root,'Brake_rotor',[.52,.55,.58],.44,.58);
   weightNormals(root,'Body',n=>Math.abs(n.y)>.9);
   break;
  case 'CAR03':
   finish(root,'TwiXeR_992_taillight_running.001',[.62,.009,.016],.23,.18);
   finish(root,'TwiXeR_992_antichrome.002',[.49,.009,.015],.19,.14,.48);
   finish(root,'TwiXeR_992_wheels_chrome_1',[.135,.155,.18],.28,.7);
   finish(root,'amdb11_brake.002',[.105,.113,.122],.44,.66);
   finish(root,'Scene_-_Root.002',[.012,.014,.018],.82,.02);
   weightNormals(root,'TwiXeR_992_carPaint.003',n=>Math.abs(n.x)>.9);
   break;
  case 'CAR48': {
   const wheel=root.listMeshes().find(m=>m.getName()==='euansenna_wheel1paint_senna_raceparts_0');
   const rim=wheel?.listPrimitives().find(p=>p.getMaterial()?.getName()==='senna_raceparts');
   if(!rim)throw Error('Missing Senna rim');
   rim.setMaterial(doc.createMaterial('CarTown_Graphite').setBaseColorFactor([.13,.147,.17,1])
    .setMetallicFactor(.74).setRoughnessFactor(.28));
   finish(root,'a_carbon',[.022,.026,.034],.31,.31);
   finish(root,'Scene_-_Root.002',[.012,.014,.018],.82,.02);
   weightNormals(root,'sennapaintmain',n=>Math.abs(n.x)>.9);
   break;
  }
  case 'CAR178':
   separateBroncoRims(doc,scene);
   break;
  case 'CAR07':
   removeJeskoHoodCopies(root);
   finish(root,'jeskoVehicle_Exterior_mm_wheel1',[.98,.98,.98],.26,.6);
   finish(root,'jeskoVehicle_Exterior_mm_tyre1',[.21,.21,.21],.8,.02);
   weightNormals(root,'jeskoVehicle_Exterior_mm_ext1',n=>Math.abs(n.x)>.88);
   break;
  case 'CAR21':
   separateCaymanLenses(doc);
   // The RGB reflector atlas has no alpha channel. Draw the backing
   // before the transparent lenses, even when viewed from the side.
   finish(root,'Porsche_718CaymanGT4_2020LightA_Material',[1,1,1],.2,.72).setAlphaMode('OPAQUE');
   weightNormals(root,'Porsche_718CaymanGT4_2020Paint_Material',n=>Math.abs(n.x)>.89);
   break;
  case 'CAR163':
   finish(root,'Meshesuntitleduniqueid1500201Mtl',[.39,.027,.04],.21,.16,.5);
   finish(root,'Meshesuntitleduniqueid1500191Mtl',[.36,.009,.018],.24,.34);
   finish(root,'Meshesuntitleduniqueid10560021Mtl',[.76,.8,.85],.26,.74);
   weightNormals(root,'Meshesuntitleduniqueid1500011Mtl',n=>Math.abs(n.x)>.9);
   break;
  case 'CAR09':
   separateCorvetteSpokes(doc);
   weightNormals(root,'Body_Color',n=>Math.abs(n.x)>.9);
   break;
  case 'CAR10':
   // Keep the source's octahedral normal compression on this dense mesh.
   doc.createExtension(EXTMeshoptCompression).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER});
   finish(root,'Material.008',[.065,.074,.083],.45,.67);
   finish(root,'Material.009',[.19,.213,.24],.31,.78);
   break;
  case 'CAR24':
   alignEmiraCap(root);
   for(const paint of ['Paint0011Mtl','Paint0021Mtl'])weightNormals(root,paint,n=>Math.abs(n.x)>.88);
   break;
  case 'CAR205':
   separateRims(doc,/^Object_(9|13|21|27)\.001_DARK_GRAY_0$/,'DARK_GRAY');
   weightNormals(root,'M_Body_paint.002',n=>Math.abs(n.y)>.9);
   break;
  case 'CAR212': {
   const pane=root.listMeshes().find(m=>m.getName()==='G-class_doorglass_RL_tint_ExtWindows_0');
   const glass=root.listMaterials().find(m=>m.getName()==='G-class_glass_tint');
   if(!pane || !glass)throw Error('Missing G-Class side glazing');
   pane.listPrimitives()[0].setMaterial(glass);
   separateRims(doc,/^_wheel_(rr|lr|lf|rf)_+SUB\d_gt_35_0$/,'G900_rocket_urus_27__PAINT_2_0');
   weightNormals(root,'bodypaint',n=>Math.abs(n.x)>.92);
   break;
  }
  case 'CAR340':
   finish(root,'chrome2__env_6_spec_trans',[.032,.068,.107],.16,.12,.58);
   for(const rubber of ['tyre_tre','tyre_sidewall'])finish(root,rubber,[1,1,1],.84,0);
   break;
  // Side panels face local X except on the M4, where they face Z.
  case 'CAR14':
   finish(root,'glossy_black.003',[.095,.109,.126],.27,.72);
   weightNormals(root,'body.012',n=>Math.abs(n.x)>.87);
   break;
  case 'CAR66':
   weightNormals(root,'amdb11',n=>Math.abs(n.x)>.86);
   break;
  case 'CAR100':
   weightNormals(root,'EXT_paint',n=>Math.abs(n.x)>.86);
   break;
  case 'CAR105':
   weightNormals(root,'M4xNME_Paint',n=>Math.abs(n.z)>.87);
   softenPanels(root,'M4xNME_Paint',n=>Math.abs(n.z)>.89);
   break;
  case 'CAR143':
   finish(root,'material',[.115,.134,.155],.27,.72);
   finish(root,'Brake_Disk',[.07,.076,.08],.43,.62);
   break;
  case 'CAR181':
   weightNormals(root,'CAR_Livrea',n=>Math.abs(n.x)>.85);
   softenPanels(root,'CAR_Livrea',n=>Math.abs(n.x)>.89);
   break;
  case 'CAR256':
   weightNormals(root,'SL63_paint',n=>Math.abs(n.x)>.86);
   break;
  // The quantized meshes use different local up axes. Limit the filter to
  // upward-facing bodywork, leaving the pillars, door seams and trim intact.
  case 'CAR15':
   softenPanels(root,'Paint1Mtl',(n,p)=>n.y>.88 && p[1]>.1);
   break;
  case 'CAR32':
   repairAventadorGlass(root);
   break;
  case 'CAR108':
   weightNormals(root,'f06d_body',n=>n.z>.91);
   break;
  // The A6 uses Z across the car. The X-Trail and Elantra use X.
  case 'CAR201':
   smoothA6Doors(root);
   break;
  case 'CAR213':
   weightNormals(root,'Car_Paint',n=>Math.abs(n.x)>.9);
   break;
  case 'CAR228':
   weightNormals(root,'hHyundai_ElantraNRewardRecycled_2022Paint_Material1',n=>Math.abs(n.x)>.9);
   break;
  case 'CAR237':
   weightNormals(root,'body',n=>n.y<-.9);
   weightNormals(root,'black_glass');
   weightNormals(root,'body',n=>Math.abs(n.x)>.88);
   smoothE39Doors(root);
   finish(root,'Scene_-_Root',[.085,.097,.113],.28,.72);
   break;
  case 'CAR22':
  case 'CAR141': {
   const name=id==='CAR22'?'McLaren_ArturaRewardRecycled_2022Window_Material':'Ferrari_RomaRewardRecycled_2020Window_Material';
   const pane=finish(root,name,[.026,.052,.077],.16,.12,.56);
   // Vertex alpha was exported as 0–3/255, cancelling the material tint.
   for(const mesh of root.listMeshes())for(const part of mesh.listPrimitives()){
    if(part.getMaterial()!==pane)continue;
    const colors=part.getAttribute('COLOR_0');
    for(let i=0;i<colors.getCount();i++){
     const rgba=colors.getElement(i,[]);
     rgba[3]=1;
     colors.setElement(i,rgba);
    }
   }
   pane.setExtension('KHR_materials_transmission',null);
   break;
  }
  case 'CAR247':
   finish(root,'Carro_Vidros',[.009,.023,.034],.2,.05,.73);
   finish(root,'Carro_Vidros_1',[.008,.019,.026],.23,.04,.8);
   break;
  case 'CAR135':
   separateRoofStripe(root,scene);
   break;
  case 'CAR239':
   weightNormals(root,'windowglass');
   finish(root,'windowglass',[.019,.039,.063],.24,.08,.76);
   break;
  case 'CAR144':
   separateWindows(doc,scene,'glass',p=>Math.abs(p.z)<.32,.43);
   finish(root,'material',[.08,.094,.116],.29,.69);
   break;
  case 'CAR158':
   finish(root,'mettal_in_w',[.32,.352,.386],.31,.79);
   finish(root,'mettal_in',[.32,.352,.386],.31,.79);
   finish(root,'car_glass',[.018,.04,.063],.18,.08,.7);
   weightNormals(root,'car_body_in',n=>Math.abs(n.x)>.88);
   break;
  case 'CAR203':
   separateWindows(doc,scene,'Translucent',p=>p.y>.04,.66);
   weightNormals(root,'Metallic',n=>Math.abs(n.x)>.89);
   break;
  case 'CAR234':
   finish(root,'Glass.001',[.027,.051,.072],.18,.09,.62).setBaseColorTexture(null);
   weightNormals(root,'hull.001',n=>Math.abs(n.z)>.9);
   break;
  case 'CAR236':
   weightNormals(root,'Carpaint_Pearl_Orange',n=>Math.abs(n.y)>.88);
   smoothQ3Doors(root);
   weightNormals(root,'glass_w');
   break;
  case 'CAR254':
   finish(root,'glass',[.026,.054,.073],.15,.08,.49)
    .setBaseColorTexture(null).setExtension('KHR_materials_transmission',null);
   finish(root,'tire_metal',[.026,.094,.061],.32,.52);
   softenPanels(root,'body',n=>Math.abs(n.x)>.88);
   break;
  case 'CAR261':
   separateWindows(doc,scene,'Matte__82000000__env_5_spec_trans',p=>p.y>.015,.64);
   // The two low fog lamp faces share black trim with the upper grille.
   splitFinish(doc,scene,'Matte__6E000000__env_5_spec_trans',p=>p.y<-.07,
    doc.createMaterial('CarTown_FogLamp').setBaseColorFactor([.23,.265,.3,1])
     .setMetallicFactor(.56).setRoughnessFactor(.24));
   finish(root,'wheel__env_5_spec',[.26,.287,.324],.32,.69);
   finish(root,'disk',[.114,.128,.149],.46,.6);
   break;
  case 'CAR274':
   softenPanels(root,'Carroserie',n=>Math.abs(n.x)>.88 || n.z<-.9);
   finish(root,'Phares_AV',[.57,.65,.73],.21,.1);
   break;
  case 'CAR111':
   straightenE30(root);
   splitFinish(doc,scene,'BMW_E30_M3_LENS',p=>p.z<-.4,lampCover(doc,true));
   weightNormals(root,'BMW_E30_M3_PAINT',n=>Math.abs(n.x)>.89);
   break;
  case 'CAR169':
   setCrownStance(root);
   finish(root,'etk_wheel_03a',[.17,.19,.23],.3,.72);
   finish(root,'s210_lights_glass',[.22,.31,.42],.15,.12,.33);
   break;
  case 'CAR174':
   splitFinish(doc,scene,'Faraglass1Mtl',p=>p.y<.04 && p.x<-.4,lampCover(doc,true));
   splitFinish(doc,scene,'Faraglass1Mtl',p=>p.y<.04,lampCover(doc));
   weightNormals(root,'PaintFl1Mtl',n=>Math.abs(n.z)>.89);
   break;
  case 'CAR202':
   splitFinish(doc,scene,'glass',p=>p.y<.053 && p.x<-.4,lampCover(doc,true));
   splitFinish(doc,scene,'glass',p=>p.y<.053,lampCover(doc));
   finish(root,'glass',[.013,.031,.048],.19,.08,.69);
   weightNormals(root,'varnish',n=>Math.abs(n.z)>.9);
   break;
  case 'CAR224':
   splitFinish(doc,scene,'Translucent_Glass_Gray',p=>p.y<.035,lampCover(doc));
   finish(root,'M_0131_Silver',[.158,.182,.217],.32,.73);
   finish(root,'M_0132_LightGray',[.109,.127,.156],.39,.68);
   break;
  case 'CAR244':
   splitFinish(doc,scene,'Meshpart19Mtl',p=>p.y<.035,lampCover(doc));
   finish(root,'Meshpart19Mtl',[.026,.053,.079],.18,.09,.56);
   finish(root,'01Mtl',[.026,.053,.079],.18,.09,.56);
   finish(root,'Rleft1Mtl',[.59,.004,.011],.19,.17);
   splitFinish(doc,scene,'05Mtl',p=>p.z<0,lampCover(doc,true));
   // Brake1Mtl is shared by the grille, trim, wheels and rear light band.
   splitFinish(doc,scene,'Brake1Mtl',p=>p.z<-.41 && p.y>.011 && p.y<.056,
    doc.createMaterial('CarTown_TailBand').setDoubleSided(true)
     .setBaseColorFactor([.32,.003,.008,1]).setMetallicFactor(.24).setRoughnessFactor(.24),true);
   splitFinish(doc,scene,'Brake1Mtl',p=>{
    const front=p.z>0;
    return Math.abs(p.x)>.145 && Math.hypot(p.z-(front ? .322 : -.27),p.y+(front ? .094 : .096))<.056;
   },doc.createMaterial('CarTown_Graphite').setDoubleSided(true)
    .setBaseColorFactor([.09,.105,.125,1]).setMetallicFactor(.7).setRoughnessFactor(.28),true);
   weightNormals(root,'Meshpart12Mtl',n=>Math.abs(n.x)>.9);
   break;
  case 'CAR265':
   rebuildSCrossGlass(doc);
   fitSCrossLiners(doc,scene);
   break;
  case 'CAR266':
   finish(root,'vpc_v1_006_09',[.37,.003,.008],.21,.15,.79);
   finish(root,'vpc_v1_006_25',[.16,.187,.216],.3,.72);
   finish(root,'vpc_v1_006_18',[.32,.39,.48],.28,.46);
   break;
  case 'CAR233':
   softenPanels(root,'primary.002',(n,p)=>p[1]>=.19 && n.y>=.8);
   break;
  case 'CAR30':
   smoothPanels(root);
   finish(root,'Material.011',[.012,.023,.033],.14,.16);
   finish(root,'Material.014',[.023,.035,.048],.19,.18);
   finish(root,'Material.002',[.19,.21,.235],.28,.45);
   finish(root,'Material.021',[.012,.014,.016],.8,0);
   break;
  case 'CAR26':
   finish(root,'glass',[.023,.047,.067],.17,.09,.65);
   break;
  case 'CAR98':
   finish(root,'glass',[.028,.056,.08],.17,.1,.56);
   break;
  case 'CAR140':
   finish(root,'Gto84fenderr1Mtl',[.255,.27,.295],.29,.68);
   break;
  case 'CAR216':
   finish(root,'CarTown_Honey',[.12,.135,.155],.43,.64);
   break;
  case 'CAR217':
   finish(root,'CarTown_Honey',[.52,.013,.007],.28,.32);
   break;
  case 'CAR152':
   finish(root,'windows',[.022,.045,.046],.16,.1,.58);
   break;
  case 'CAR182':
   finish(root,'Windows',[.025,.044,.055],.14,.1,.68);
   finish(root,'Marina_Bay_Blue_Metallic',[.68,.725,.79],.28,.32);
   finish(root,'Rims1',[.18,.205,.22],.3,.72);
   break;
  case 'CAR214':
   fitForesterGlass(doc,scene);
   finish(root,'0131_Silver',[.29,.32,.35],.3,.65);
   break;
  case 'CAR238':
   finish(root,'Material_0',[.54,.022,.013],.27,.32);
   finish(root,'Material_8',[.025,.046,.061],.14,.12,.66);
   finish(root,'Material_1',[.255,.285,.315],.28,.64);
   break;
  case 'CAR277':
   finish(root,'Glass1',[.018,.037,.054],.16,.12,.62);
   finish(root,'material',[.21,.235,.25],.34,.7);
   for(const name of ['mat97','mat98','mat101','mat102','mat105','mat106','mat109','mat110'])finish(root,name,[.012,.014,.016],.79,0);
   for(let n=43;n<=50;n++)finish(root,'mat'+n,[.27,.29,.32],.32,.68);
   break;
 }
}
