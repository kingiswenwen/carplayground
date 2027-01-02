import {studioRepairs} from './catalog-studio.mjs';
import {collapseBackfaces} from './catalog-surfaces.mjs';
import {catalogWheelIds} from './catalog-wheels.mjs';
import {designs} from './catalog-wheel-designs.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {flatten,join,weld,simplifyPrimitive,prune,textureCompress,meshopt,getSceneVertexCount,VertexCountMethod} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const models=JSON.parse(await fs.readFile('content/vehicle-models.json','utf8'));
const release=JSON.parse(await fs.readFile('content/r3.json','utf8'));
const selected=process.argv.slice(2);
const statistics=[];
// A compact car that is already inside the road budget should keep its door
// seams, arches and lights. Limit the geometric error on larger models too.
const targetTriangles=42000;
const maxRelativeError=0.003;

// Preserve thin, layered surfaces and small window panes as authored. These
// names are scoped to the reviewed cars; other cars retain their existing LOD.
const protectedParts = {
 CAR210: /^(kia_sportage_mat_36__1\.002|CarTown_(ClearLens|RedLens|LensRibs|Bulb|Reflector))$/,
 CAR215: /^(Glass|CarTown_(DoorGap|Hinge|HingePin|Bezel))$/,
 CAR220: /^(Glass|Clear|CarTown_(DoorGap|LensRibs|Bulb|Reflector))$/,
 CAR230: /^(Glass|CarTown_(Intake|IntakeRim))$/,
 CAR241: /^(Window_M|CarTown_(Window|SideGlass|Pillar|Bezel))$/,
 CAR246: /^(Glass|CarTown_(DoorGap|Grille|LensRibs|Bulb|Reflector))$/,
 CAR251: /^CarTown_(Window|ClearLens|LensRibs|Bulb|Reflector)$/,
 CAR253: /^(2021_Kia_Picanto_GT-Line_Windows|CarTown_(LensRibs|Bulb|Reflector))$/,
 CAR324: /^(M_2023_Honda_WR_V_RS_(GlassLamp|Windows)|CarTown_(Cockpit|Seats|Upholstery|FogRim|LensRibs|Bulb|Reflector))$/,
 CAR308: /^(Window_Glass_Clear|Headlights|CarTown_(Bezel|Fluting|Bulb|DoorGap|Grille))$/,
 CAR322: /^(glass|Headlight_glass|CarTown_(Bezel|Fluting|Bulb|DoorGap|Hinge|HingePin|Radiator|Surround))$/,
 CAR334: /^(Glass_IOR|CarTown_(Window|StopLamp|TailRibs|Indicator))$/,
 CAR347: /^(glass|light|CarTown_(Bezel|Fluting|Bulb|DoorGap|Hinge|HingePin|Radiator|Surround))$/,
 CAR323: /^(window(\.001)?|CarTown_(LensRibs|Reflector|Bulb|ClearLens|RedLens|Handle|HandlePocket|Cockpit|Seats|Upholstery|Indicator))$/,
 CAR325: /^(radiator|Shape03|tail_ligh|trunk_[12]|CarTown_(Indicator|ReversingLamp|TailRibs))$/,
 CAR326: /^(00_-_HB20_-_2015_-_Vidros.*|CarTown_(LensRibs|Reflector|Bulb|ClearLens|ReflectorStrip))$/,
 CAR327: /^(Translucent_Glass_Gray.*|CarTown_(DoorGap|LensRibs|Reflector|Bulb|RedLens|Indicator|ReversingLamp))$/,
 CAR332: /^CarTown_(ClearLens|Intake|IntakeRim)$/,
 CAR335: /^(glass|CarTown_(ClearLens|RedLens|Grille|Intake|DoorGap|Indicator|ReversingLamp|TailRibs|LensRibs|Reflector|Bulb))$/,
 CAR336: /^(Vitre|Feux_rouge|CarTown_(LensRibs|Reflector|Bulb|BumperMount|Indicator|ReversingLamp|TailRibs))$/,
 CAR338: /^(wire_006134006_10|CarTown_(ClearLens|LensRibs|Reflector|Bulb))$/,
 CAR346: /^(Color_A03|CarTown_(TailRibs|Indicator|ReversingLamp))$/,
 CAR348: /^(window|lglass|CarTown_(ClearLens|Fins|Indicator|ReversingLamp|TailRibs|LensRibs|Reflector|Bulb))$/,
 CAR349: /^(Translucent_Glass_Gray|CarTown_(ClearLens|DoorGap|Handle|Grille|GrilleRim|Fins|TailRibs|ReversingLamp|Indicator|Seats|Upholstery|Cockpit|LensRibs|Reflector|Bulb))$/,
 CAR208: /^(glass|CarTown_(ClearLens|RedLens|LensRibs|Reflector|Bulb))$/,
 CAR214: /^(Forester_window_glass|CarTown_(ClearLens|RedLens|LensRibs|Reflector|Bulb|Indicator|ReversingLamp))$/,
 CAR270: /^(2021_Toyota_Fortuner_GV_and_Q_(Windows|DRLs|HeadLightsGlass|TailightsGlass)|CarTown_(LensRibs|Reflector|Bulb|Handle))$/,
 CAR307: /^CarTown_(Daylight|Window|Cockpit|Seats|Upholstery|LensRibs|Reflector|Bulb|TailRibs|Indicator)$/,
 CAR309: /^(Windows1Mtl|RoofRackB1Mtl|CarTown_(LensRibs|Reflector|Bulb))$/,
 CAR312: /^(CarTown_(Window|ClearLens|RedLens))$/,
 CAR313: /^(glass|CarTown_(Cockpit|Seats|Upholstery|TailRibs|RedLens|Indicator|ReversingLamp))$/,
 CAR315: /^(ttntraffic_(darkglass|windowglass\.001)|CarTown_(Grille|LensRibs|Reflector|Bulb))$/,
 CAR316: /^(Vidros|CarTown_(Indicator|ReversingLamp|Cockpit|Seats|Upholstery|Bulb|LensRibs|Reflector|BumperTrim))$/,
 CAR318: /^(glass|CarTown_(TailRibs|ReversingLamp|LensRibs|Reflector|Bulb))$/,
 CAR242: /^(HeadlightGlass1Mtl\.001|Windows1Mtl\.002|CarTown_(Grille|RedLens|ClearLens))$/,
 CAR248: /^(Material_(2|1[367])|CarTown_(ClearLens|Bulb|Reflector|Indicator|LensRibs))$/,
 CAR250: /^(GLASS_.*|CarTown_(ClearLens|TailRibs))$/,
 CAR269: /^(Window|CarTown_(ClearLens|RedLens|Bulb|Reflector|LensRibs))$/,
 CAR272: /^(material_22|CarTown_(Window|LensRibs|Reflector|Bulb|TailRibs))$/,
 CAR278: /^(TransLampu|CarTown_(Window|Handle|Cockpit|Seats|Upholstery))$/,
 CAR311: /^(vidros|CarTown_(DoorGap|Handle|HandlePocket|Cockpit|Seats|Upholstery|LensRibs|Reflector|Bulb|TailRibs|Indicator|ReversingLamp|GrilleLiner))$/,
 CAR314: /^(BlackGlass|CarTown_(Cockpit|Seats|Upholstery|LensRibs|Reflector|Bulb|TailRibs|Indicator))$/,
 CAR317: /^(Windows|CarTown_(Cockpit|Seats|Upholstery|LensRibs|Reflector|Bulb|DoorGap|RedLens|Indicator|ReversingLamp))$/,
 CAR319: /^(glass|CarTown_(Cockpit|Seats|Upholstery|LensRibs|Reflector|Bulb|ClearLens))$/,
 CAR321: /^(glass|CarTown_(Cockpit|Seats|Upholstery|Grille|Bezel|Reflector|LampRing))$/,
 CAR328: /^(Window|CarTown_(Cockpit|Seats|Upholstery|Antenna|Sill|Bezel|Reflector|LampRing))$/,
 CAR330: /^(CarTown_(Window|RedLens|ClearLens|Reflector|Bulb|LensRibs|Indicator|ReversingLamp|TailRibs))$/,
 CAR341: /^(Window|CarTown_(ClearLens|Reflector|Bulb|LensRibs|Indicator|TailRibs))$/,
 CAR113: /^(Material(\.004)?|CarTown_(Louvers|Reflector|LampBezel|Bulb|LensRibs))$/,
 CAR119: /^CarTown_(LampBezel|LampBowl|Bulb)$/,
 CAR152: /^(windows|disk|CarTown_(ClearLens|RedLens|Grille|GrilleSupport))$/,
 CAR168: /^(Window|CarTown_(Cockpit|Seats|Upholstery|DoorGap))$/,
 CAR185: /^(Cristal(\.001)?|Material\.001|CarTown_(Indicator|EngineVents))$/,
 CAR221: /^(Translucent_Glass_Gray(\.001)?|Taillight_Glass|CarTown_(DoorGap|Grille|ClearLens))$/,
 CAR161: /^CarTown_(ClearLens|RedLens|Indicator|ReversingLamp|LensRibs)$/,
 CAR182: /^(Windows|CarTown_(RearGlass|WindowSeal|ClearLens|RedLens|Reflector|Projector))$/,
 CAR238: /^(Material_8|CarTown_(ClearLens|RedLens|Grille|FogLamp|FogRim))$/,
 CAR173: /^CarTown_(Grille|ClearLens|Reflector|Hubcap)$/,
 CAR225: /^(glass|front_lamps|CarTown_(ClearLens|RedLens|DoorGap|Hinge|HingePin|SlidingDoor|Barrel))$/,
 CAR231: /^(CGphong[18]SG1|CarTown_(ClearLens|DoorGap|Hinge|HingePin|Barrel))$/,
 CAR245: /^CarTown_(Barrel|Grille|Tailgate|ClearLens)$/,
 CAR264: /^CarTown_(Barrel|Grille|Reflector|RedLens|ClearLens)$/,
 CAR277: /^(Glass[123]|CarTown_(Barrel|Tailgate|Grille|ClearLens))$/,
 CAR329: /^CarTown_(Barrel|Reflector|HeadlightRim|HeadlightSocket|Projector)$/,
 CAR331: /^CarTown_(Barrel|DoorGap|Seal|Steel)$/,
 CAR337: /^(Material\.014|CarTown_(Barrel|Indicator|LensRibs|ReversingLamp|ClearLens))$/,
 CAR257: /^(Translucent_Glass_Gray_1|CarTown_(DoorGap|Hinge|HingePin|Barrel|SlidingDoor))$/,
 CAR310: /^(material_5|CarTown_(ClearLens|Seal|Barrel|SlidingDoor|Hatch))$/,
 CAR06: /^(pag_glass|pag_runninglight|CarTown_(Red|Clear)Lens)$/,
 CAR08: /^(GlassMtl|GlassRed|CarTown_(Red|Clear)Lens)$/,
 CAR31: /^(GLASS|Material\.00[678]|CarTown_(Cockpit|Seats|Upholstery))$/,
 CAR39: /^(Glass|LIGT_(RED|BLC)|material_31|CarTown_(ClearLens|Hub|Caliper))$/,
 CAR62: /^(GlassClear|CSR2_Light|CarTown_(RedLens|Exhaust|Grille|Duct))$/,
 CAR11: /^(glass|CarTown_(Clear|Red)Lens|white_lights|red_lights)$/,
 CAR30: /^(Material\.(011|012|017|003)|CarTown_(ClearLens|Barrel))$/,
 CAR194: /^(Car_backlight_glass(_red)?|Car_Windows_All|CarTown_(ClearLens|Indicator)|head_light)$/,
 CAR29: /^(pickup_glass|CarTown_ClearLens|gavril_taillight_lowhighbeam_L)$/,
 CAR45: /^(Glass(_2|_overlay|_rearlight)?\.002|Headlights_lights\.002)$/,
 CAR03: /^TwiXeR_992_(carPaint\.003|carbon_roof\.001|glass\.004|blackGlass\.001)$/,
 CAR05: /^(Rin1Mtl|CarTown_(Rotor|Hub|Caliper))$/,
 CAR07: /^jeskoVehicle_Exterior_mm_(ext|windows|wheel|tyre)1$/,
 CAR09: /^(Body_Color|Black|Windshield|Other_Glasses_than_Windshield)$/,
 CAR10: /^Material(\.001|\.032)?$/,
 CAR14: /^(body\.012|Glass\.013|glass\.018|tailight\.001)$/,
 CAR15: /^(Paint1Mtl|Wind1Mtl)$/,
 CAR21: /2020(Paint|Window)_Material$|^CarTown_(Clear|Red)Lens$/,
 CAR22: /Window/,
 CAR23: /_(Bianco|Windows|BlackRoof|Tires|Chrome1|WindowsTrims)$/,
 CAR24: /^(Paint(001|002)?1Mtl|Glass0021Mtl|Wheel02lr00[159]1Mtl)$/,
 CAR32: /^(CARROSSERIE|GLASS)$/,
 CAR43: /^(material|F40_Skin)$/,
 CAR48: /^(sennapaintmain|sennapaint|senna_glass)$/,
 CAR56: /^CarTown_(RearPanel|RedLens)$/,
 CAR60: /^M_Glass_Hitam$/,
 CAR66: /^amdb11(_roof|_glass|_rearglass)?$/,
 CAR89: /^WindowGlass$/,
 CAR100: /^(EXT_hubcaps|tires_mat|EXT_paint)$/,
 CAR105: /^M4xNME_Paint$|_Paint2|_Carbon1|_Colorable1|_red\./,
 CAR108: /^(f06d_body|quati_glass|quati_glass\.002)$/,
 CAR111: /^(BMW_E30_M3_(WINDOWS|LENS)|CarTown_RedLens)$/,
 CAR118: /^(Car_Body|Glass)$/,
 CAR120: /^(CarTown_Barrel|CarTown_Reflector|Glace|Material\.001)$/,
 CAR125: /^(tinted_glass|glossblack)$/,
 CAR135: /^(body|decals)$/,
 CAR141: /Window_Material$/,
 CAR143: /^(Carpaint|Carpaint_Black|Carbon_Mult50|Windows_alpha|Tyre)$/,
 CAR144: /^(carpaint|CarTown_Window)$/,
 CAR147: /^CarTown_(Rotor|ClearLens|RedLens)$/,
 CAR149: /^(generic_windows_2|CarTown_(Barrel|ClearLens|RedLens))$/,
 CAR158: /^car_glass$/,
 CAR160: /^(CarTown_Barrel|Headlight|Tail)$/,
 CAR163: /^Meshesuntitleduniqueid(1500011|1500081|1500201|10560021)Mtl$/,
 CAR165: /^(CarTown_Barrel|M_2022_Suzuki_Swift_SWIFT_ZP_EX_PARTS_GLASS_MAT)$/,
 CAR169: /^s210_lights_glass$/,
 CAR171: /^glass\./,
 CAR174: /^(Faraglass1Mtl|CarTown_(Clear|Red)Lens)$/,
 CAR177: /^CarTown_Grille$/,
 CAR178: /glasswindows|vitres|tyrewall|Carbonized_Grey/,
 CAR181: /^(CAR_Livrea|CAR_Cerchione|CAR_GommaBattistrada|DAMAGE_GLASS)$/,
 CAR192: /^(Piano|BlackGlass|Headlight)$/,
 CAR201: /^(CarTown_Alloy|CarTown_Sidewall|Translucent)$/,
 CAR202: /^(glass|CarTown_(Clear|Red)Lens)$/,
 CAR203: /^(Metallic|CarTown_Window)$/,
 CAR205: /^(M_Body_paint\.002|M_glass|NEUMA|Black_Paint)$/,
 CAR206: /^(winshield|CarTown_ClearLens)$/,
 CAR209: /^(Body|Vitre.*|Interieur_texture)$/,
 CAR212: /^(bodypaint|G-class_glass|G-class_glass_tint)$/,
 CAR213: /^(Car_Paint|xtluntaiB1)$/,
 CAR218: /^CarTown_Window$/,
 CAR222: /^(vidrios|CarTown_(Barrel|ClearLens|RedLens|Grille))$/,
 CAR223: /^(Carro_Vidros|CarTown_ClearLens)$/,
 CAR224: /^(Translucent_Glass_Gray|CarTown_ClearLens)$/,
 CAR228: /2022(Paint|Window)_Material1$/,
 CAR232: /^RED_GLASS$/,
 CAR233: /^primary\.002$/,
 CAR234: /^Glass\.001$/,
 CAR235: /^(Translucent|CarTown_ClearLens)$/,
 CAR236: /^(Carpaint_Pearl_Orange|glass_w)$/,
 CAR237: /^(body|black_glass|window)$/,
 CAR239: /^windowglass$/,
 CAR240: /RODACINZA|BRIDGESTONE|CUBORODA/,
 CAR244: /^(01Mtl|05Mtl|Meshpart19Mtl|Rleft1Mtl|CarTown_TailBand|CarTown_(Clear|Red)Lens)$/,
 CAR247: /Vidros/,
 CAR254: /^(body|glass)$/,
 CAR255: /^sw221_paint$/,
 CAR256: /^SL63_(paint|tinted-glass|brakelight|reverselight)$/,
 CAR261: /^CarTown_Window$/,
 CAR265: /^(glass_darkB\.001|CarTown_WheelWell)$/,
 CAR266: /^vpc_v1_006_09$/,
 CAR267: /^(CarTown_(Barrel|Window)|Headlight|Tail)$/,
 CAR273: /^(0137_Black|CarTown_Window|Translucent_Glass_Block_Light5?)$/,
 CAR274: /^(Carroserie|Vitres|Phares_AV)$/,
 CAR275: /^(CarTown_Window|1994_405_Light)$/,
 CAR305: /^(CarTown_Barrel|Material__(298|363|440))$/,
 CAR306: /^(CarTown_Barrel|Tail|BlackGlass)$/,
 CAR320: /^(darkgray|default|White_lights)$/,
 CAR333: /^(CarTown_(Barrel|Grille)|MeshesrangeRoverVelarobject00[347]1Mtl)$/,
 CAR339: /^CarTown_(Window|ClearLens)$/,
 CAR340: /^(tyre_sidewall|tyre_tre|chrome2__env_6_spec_trans|white_body__prim_env_6_spec)$/,
 CAR342: /^(material_11|stTon|fari|CarTown_ClearLens)$/,
 CAR343: /^(object_11|object_4)$/,
 CAR344: /_(Windows|HeadLightsGlass|BrakeLightsGlass)$/,
 CAR345: /^(CarTown_(Window|ClearLens|RedLens)|vehiclelights128__spec_F[LR]|farois__spec)$/,
};

// Tighten the error limit on dense rims, trim and body panels that visibly
// deform at the default tolerance. These meshes can still shed triangles.
const detailedParts = {
 CAR225: /^varnish$/,
 CAR231: /^CGphong5SG1$/,
 CAR245: /^1___Default$/,
 CAR264: /^varnish$/,
 CAR277: /^Navara$/,
 CAR329: /^jeep-mainbody$/,
 CAR331: /^CarTown_(RedLens|Indicator)$/,
 CAR337: /^Material$/,
 CAR257: /^CarTown_ClearLens$/,
 CAR310: /^material_3$/,
 CAR06: /^(PAG_HUAYRA_PAINT|pag_wheels_b)$/,
 CAR08: /^(OEMPaint|Wheel[12]A)$/,
 CAR31: /^CARO$/,
 CAR39: /^(Carbon_R|CRBN_JANTE)$/,
 CAR62: /^(CSR2_CarPaint|CSR2_Wheel1A_Rim)$/,
 CAR11: /^(material|body)$/,
 CAR30: /^Material\.002$/,
 CAR194: /^(Car_body_color|material_43)$/,
 CAR29: /^(CSR2_Wheel1A_Rim|pickup)$/,
 CAR45: /^(CarTown_Graphite|Body\.002)$/,
 CAR03: /^TwiXeR_992_wheels_chrome_1$/,
 CAR09: /^CarTown_Graphite$/,
 CAR10: /^Material\.009$/,
 CAR14: /^(Front_Tire\.003|glossy_black\.003)$/,
 CAR24: /^Wheel02lr00[89]\dMtl$/,
 CAR48: /^(a_carbon|senna_chrome|CarTown_Graphite)$/,
 CAR111: /^BMW_E30_M3_(TIRE|RIM)$/,
 CAR143: /^(material|Brake_Disk)$/,
 CAR147: /^CarTown_Graphite$/,
 CAR158: /^(car_body_in|mettal_in_w)$/,
 CAR172: /^CarTown_Graphite$/,
 CAR177: /^CarTown_Graphite$/,
 CAR178: /(Wildtrak_black|CarTown_Graphite)$/,
 CAR201: /^Metallic$/,
 CAR205: /^(DARK_GRAY|CarTown_Graphite)$/,
 CAR212: /^CarTown_Graphite$/,
 CAR228: /_Wheel1A_3D_3DWheel1_/,
 CAR234: /^hull\.001$/,
 CAR237: /^Scene_-_Root$/,
 CAR256: /^SL63_silver$/,
 CAR261: /^wheel__env_5_spec$/,
};

// Preserve thin aerials and the silhouettes of separate parts. Position-only
// decimation can also slide reflections or smear a texture across panel gaps.
function simplifyRoadMesh(document, ratio, id) {
 if (ratio >= 1) return;
 for (const mesh of document.getRoot().listMeshes()) for (const part of mesh.listPrimitives()) {
  const name = part.getMaterial()?.getName() ?? '';
  if (catalogWheelIds.includes(id) && /^CarTown_(Spokes|Rim|Cap)$/.test(name)) continue;
  if (name==='CarTown_Barrel' && designs[id]?.backplate) continue;
  if (Object.hasOwn(studioRepairs,id) && /^(CarTown_|Glass$|Headlight$)/.test(name)) continue;
  if (protectedParts[id]?.test(name)) continue;
  // If the source is already close to target, preserve small parts like aerials intact.
  if ((part.getIndices()?.getCount() ?? 0) < (ratio > 0.5 ? 1800 : 180)) continue;
  const simplifier = {
   ...MeshoptSimplifier,
   simplify(indices, positions, stride, target, error) {
    const count = positions.length / stride;
    const lock = new Uint8Array(count);
    for (let axis = 0; axis < 3; axis++) {
     let low = 0, high = 0;
     for (let i = 1; i < count; i++) {
      const value = positions[i * stride + axis];
      if (value > positions[high * stride + axis]) high = i;
      if (value < positions[low * stride + axis]) low = i;
     }
     lock[low] = lock[high] = 1;
    }
    const attributes = [];
    const weights = [];
    for (const [name, weight] of [['NORMAL', 0.006], ['TEXCOORD_0', 0.025], ['COLOR_0', 0.035]]) {
     const field = part.getAttribute(name);
     if (!field) continue;
     attributes.push(field);
     for (let j = 0; j < field.getElementSize(); j++) weights.push(weight);
    }
    const data = new Float32Array(count * weights.length);
    let offset = 0;
    for (const field of attributes) {
     const value = [];
     for (let i = 0; i < count; i++) data.set(field.getElement(i, value), i * weights.length + offset);
     offset += field.getElementSize();
    }
    const reduced = MeshoptSimplifier.simplifyWithAttributes(indices, positions, stride, data, weights.length,
     weights, lock, target, error, ['Permissive', 'Prune']);
    // Tiny disconnected details may otherwise disappear as a whole group.
    return reduced[0].length ? reduced : [indices, 0];
   },
  };
  const detailed = detailedParts[id]?.test(name);
  simplifyPrimitive(part, {simplifier, ratio, error: detailed ? .0006 : maxRelativeError, lockBorder: false});
 }
}
for(const model of models){
 if(selected.length&&!selected.includes(model.id))continue;
 const document=await io.read(path.join('public',model.file));
 // Exported wire overlays can contain more edges than the solid car has faces.
 for(const mesh of document.getRoot().listMeshes())for(const primitive of mesh.listPrimitives())if(![4,5,6].includes(primitive.getMode()))mesh.removePrimitive(primitive);
 const triangles=document.getRoot().listScenes().reduce((sum,scene)=>sum+getSceneVertexCount(scene,VertexCountMethod.RENDER)/3,0);
 if (model.id === 'CAR23' || model.id === 'CAR178') {
  for (const mesh of document.getRoot().listMeshes())
   for (const part of mesh.listPrimitives()) collapseBackfaces(part);
 }
 // Budget the actual scene, including repeated wheels and other mesh instances.
 // Locking every UV border can leave a 300k-triangle source almost unchanged.
 await document.transform(flatten(),join(),weld());
 simplifyRoadMesh(document, targetTriangles / Math.max(1,triangles), model.id);
 await document.transform(prune(),textureCompress({encoder:sharp,targetFormat:'webp',resize:[512,512]}),meshopt({encoder:MeshoptEncoder,level:'medium'}));
 const output=`media/models/play/${model.id.toLowerCase()}.glb`;await fs.mkdir(path.dirname(path.join('public',output)),{recursive:true});
 await io.write(path.join('public',output),document);const bytes=await fs.readFile(path.join('public',output));const hash=createHash('sha256').update(bytes).digest('hex');
 model.playFile=output;model.playBytes=bytes.length;model.playSha256=hash;
 const asset={id:'model-play-'+model.id,kind:'model',path:output,sha256:hash,status:'approved',source:`Gameplay LOD derived from ${model.source.url}; solid surfaces retained, exporter wire overlays removed, compatible static meshes batched, bounded-error simplification, 512px WebP textures and meshopt compression. ${model.source.license}; ${model.source.author}.`};
 const index=release.assets.findIndex(a=>a.id===asset.id);if(index>=0)release.assets[index]=asset;else release.assets.push(asset);
 const after=document.getRoot().listScenes().reduce((sum,scene)=>sum+getSceneVertexCount(scene,VertexCountMethod.RENDER)/3,0);
 statistics.push({id:model.id,sourceModelSha256:model.sha256,playSha256:hash,inputTriangles:Math.round(triangles),outputTriangles:Math.round(after),bytes:bytes.length,targetTriangles,maxRelativeError});
 console.log(`${model.id}: ${model.bytes} -> ${bytes.length} bytes; ${Math.round(triangles)} -> ${Math.round(after)} rendered triangles`);
}
await fs.writeFile('content/vehicle-models.json',JSON.stringify(models,null,2)+'\n');
await fs.writeFile('content/r3.json',JSON.stringify(release,null,2)+'\n');
let previous=[];try{previous=JSON.parse(await fs.readFile('content/model-lods.json','utf8'));}catch{}
const byId = new Map([...previous, ...statistics].map(row => [row.id, row]));
await fs.writeFile('content/model-lods.json',JSON.stringify([...byId.values()],null,2)+'\n');
