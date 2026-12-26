import * as T from 'three';
import selections from '../../content/viewer-paints.json';
import type {VehicleModelSpec} from '../domain/vehicle-models';
import {getCar} from '../domain/content';
import type {PaintFinish} from '../domain/showroom-paint';

type PaintSelection={materials:string[];mode:'body'|'masked';mesh?:string;separateWheelMaterial?:boolean;source?:number[];protectedUV?:Record<string,number[][][]>};
type PaintMaterial=T.MeshStandardMaterial|T.MeshBasicMaterial;
const finishes:Record<PaintFinish,{roughness:number;metalness:number}>={
 gloss:{roughness:.17,metalness:.16},
 matte:{roughness:.85,metalness:0},
 metallic:{roughness:.31,metalness:.62},
};
export function viewerPaintSelection(spec:Pick<VehicleModelSpec,'id'|'paintMaterials'>):PaintSelection{
 return (selections as Record<string,PaintSelection>)[spec.id]||{materials:spec.paintMaterials,mode:'body'};
}

/** Viewer-only paint: keep original maps, glass, tires and gameplay color rules. */
export class ViewerPaint{
 private frame=new T.Uniform(new T.Matrix4());
 // Paint masks are defined in the unscaled car's frame, even on a turntable
 // or when a travelling car steers, changes elevation or carries a passenger.
 align(frame:T.Object3D){
   frame.updateWorldMatrix(true,false);
   this.frame.value.copy(frame.matrixWorld).invert();
 }
 private enabled=new T.Uniform(0);
 private color=new T.Uniform(new T.Color());
 private roughness=new T.Uniform(finishes.gloss.roughness);
 private metalness=new T.Uniform(finishes.gloss.metalness);
 private masks:T.CanvasTexture[]=[];
 private coats=new Map<T.MeshPhysicalMaterial,number>();
 readonly materialCount:number;
 constructor(root:T.Group,spec:Pick<VehicleModelSpec,'id'|'paintMaterials'>,bounds:T.Box3,clearcoat=false){
  const rule=viewerPaintSelection(spec),source=new T.Color(...((rule.source||[1,1,1]) as [number,number,number])).convertSRGBToLinear();
  const hi=Math.max(source.r,source.g,source.b),lo=Math.min(source.r,source.g,source.b);
  const sourceHue=new T.Vector3(source.r,source.g,source.b).divideScalar(hi||1);
  const masked=rule.mode==='masked',neutral=hi-lo<.15,size=bounds.getSize(new T.Vector3());
  const wheelPositions=getCar(spec.id)?.game?.wheels.map(wheel=>wheel.x*1.1-.05)||[.23,.78];
  const clones=new Map<PaintMaterial,PaintMaterial>();
  root.traverse(object=>{
   if(!(object instanceof T.Mesh)||rule.mesh&&!new RegExp(rule.mesh).test(object.name))return;
   const paint=(original:T.Material)=>{
    if(!(original instanceof T.MeshStandardMaterial||original instanceof T.MeshBasicMaterial)||!rule.materials.includes(original.name))return original;
    let material=clones.get(original);if(material)return material;
    if(clearcoat&&!masked&&original instanceof T.MeshStandardMaterial&&
       !(original instanceof T.MeshPhysicalMaterial)&&!original.roughnessMap&&!original.metalnessMap){
     const body=new T.MeshPhysicalMaterial();
     // Standard.copy resets defines. Preserve the physical shader flags.
     const physical=body.defines;
     T.MeshStandardMaterial.prototype.copy.call(body,original);
     body.defines=physical;
     body.clearcoat=.45;body.clearcoatRoughness=.18;material=body;
    }else material=original.clone();
    if(!masked&&material instanceof T.MeshPhysicalMaterial&&material.clearcoat>0)this.coats.set(material,material.clearcoat);
    clones.set(original,material);
    // Photogrammetry can bake gray glass and gray paint into the same atlas.
    // Registered UV polygons protect that glass without replacing the source map.
    const polygons=rule.protectedUV?.[original.name];let mask:T.CanvasTexture|undefined;
    if(polygons&&original.map){
     const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const context=canvas.getContext('2d')!;
     context.fillStyle='white';context.fillRect(0,0,256,256);context.fillStyle='black';
     for(const polygon of polygons){context.beginPath();polygon.forEach(([x,y],index)=>index?context.lineTo(x*256,y*256):context.moveTo(x*256,y*256));context.closePath();context.fill();}
     mask=new T.CanvasTexture(canvas);mask.flipY=original.map.flipY;this.masks.push(mask);
    }
    // Some models reuse the body texture for emission. Keep lamps and other
    // unpainted details lit without adding the original hue back into new paint.
    const sharedEmission = original instanceof T.MeshStandardMaterial && original.map && original.emissiveMap === original.map;
    material.onBeforeCompile=shader=>{
     if(mask)shader.uniforms.viewerPaintMask=new T.Uniform(mask);
     Object.assign(shader.uniforms,{viewerBodyFrame:this.frame,viewerPaintEnabled:this.enabled,viewerPaintColor:this.color,viewerPaintRoughness:this.roughness,viewerPaintMetalness:this.metalness,
      viewerPaintMode:new T.Uniform(masked?(neutral?2:1):0),viewerPaintSource:new T.Uniform(sourceHue),
      viewerPaintMin:new T.Uniform(bounds.min),viewerPaintSize:new T.Uniform(size),viewerPaintAlongZ:new T.Uniform(size.z>size.x?1:0),
      viewerProtectAxles:new T.Uniform(rule.separateWheelMaterial?0:1),viewerPaintAspect:new T.Uniform(Math.max(size.x,size.z)/Math.max(size.y,.001)),viewerPaintWheels:new T.Uniform(new T.Vector2(wheelPositions[0],wheelPositions[1]))});
     shader.vertexShader='uniform mat4 viewerBodyFrame;\nvarying vec3 vViewerPaintPosition;\nuniform vec3 viewerPaintMin;\nuniform vec3 viewerPaintSize;\n'+shader.vertexShader;
     shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvViewerPaintPosition=((viewerBodyFrame*modelMatrix*vec4(transformed,1.0)).xyz-viewerPaintMin)/max(viewerPaintSize,vec3(0.001));');
     shader.fragmentShader=(mask?'uniform sampler2D viewerPaintMask;\n':'')+'varying vec3 vViewerPaintPosition;\nuniform float viewerPaintEnabled;\nuniform vec3 viewerPaintColor;\nuniform float viewerPaintRoughness;\nuniform float viewerPaintMetalness;\nuniform float viewerPaintMode;\nuniform vec3 viewerPaintSource;\nuniform float viewerPaintAlongZ;\nuniform float viewerProtectAxles;uniform float viewerPaintAspect;\nuniform vec2 viewerPaintWheels;\n'+shader.fragmentShader;
     shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float viewerPaintWeight=0.0;
      if(viewerPaintEnabled>0.5){
       vec3 originalPaint=diffuseColor.rgb;
       float highPaint=max(max(originalPaint.r,originalPaint.g),originalPaint.b);
       float lowPaint=min(min(originalPaint.r,originalPaint.g),originalPaint.b);
       float paintMask=1.0;
       if(viewerPaintMode>1.5){
        float saturationPaint=(highPaint-lowPaint)/max(highPaint,0.0001);
        paintMask=(1.0-smoothstep(0.15,0.4,saturationPaint))*smoothstep(0.0005,0.025,highPaint);
       }else if(viewerPaintMode>0.5){
        vec3 huePaint=originalPaint/max(highPaint,0.0001);
        paintMask=(1.0-smoothstep(0.3,0.8,length(huePaint-viewerPaintSource)))*smoothstep(0.01,0.05,highPaint);
       }
       if(viewerPaintMode>0.5){
        float longPaint=mix(vViewerPaintPosition.x,vViewerPaintPosition.z,viewerPaintAlongZ);
        float sidePaint=abs(mix(vViewerPaintPosition.z,vViewerPaintPosition.x,viewerPaintAlongZ)*2.0-1.0);
        float axlePaint=min(length(vec2((longPaint-viewerPaintWheels.x)*viewerPaintAspect,vViewerPaintPosition.y-0.25)),length(vec2((longPaint-viewerPaintWheels.y)*viewerPaintAspect,vViewerPaintPosition.y-0.25)));
        // Only shared wheel/body atlases need extra protection around the axles.
        paintMask*=mix(1.0,smoothstep(0.28,0.35,axlePaint),viewerProtectAxles*smoothstep(0.45,0.75,sidePaint));
       }
       ${mask?'paintMask*=texture2D(viewerPaintMask,vMapUv).r;':''}
       float paintDetail=0.55+0.45*clamp(highPaint,0.0,1.0);
       diffuseColor.rgb=mix(originalPaint,viewerPaintColor*paintDetail,paintMask);
       viewerPaintWeight=paintMask;
      }`);
     // The same mask protects the material on glass and trim baked into the atlas.
     shader.fragmentShader=shader.fragmentShader
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,viewerPaintRoughness,viewerPaintWeight);')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,viewerPaintMetalness,viewerPaintWeight);');
     if(sharedEmission)shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1.0 - viewerPaintWeight;');
    };
    material.customProgramCacheKey=()=> 'viewer-body-paint-v5'+(mask?'-atlas-mask':'')+(sharedEmission?'-shared-emission':'');
    return material;
   };
   object.material=Array.isArray(object.material)?object.material.map(paint):paint(object.material);
  });
  this.materialCount=clones.size;
 }
 dispose(){for(const mask of this.masks)mask.dispose();this.masks=[];}
 setPaint(color:string|null,finish:PaintFinish){
  this.enabled.value=color?1:0;
  this.coats.forEach((base,body)=>{
   body.clearcoat=color&&finish==='matte'?0:base;
  });
  if(color)this.color.value.set(color);
  this.roughness.value=finishes[finish].roughness;
  this.metalness.value=finishes[finish].metalness;
 }
}
