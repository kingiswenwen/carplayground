import * as T from 'three';

const width=192,height=96,spread=1.24;

export function makeContactShadow(){
 const texture=new T.DataTexture(new Uint8Array(width*height*4),width,height);
 texture.minFilter=texture.magFilter=T.LinearFilter;
 const shadow=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
  color:'#17202d',map:texture,transparent:true,depthWrite:false,toneMapped:false,
 }));
 shadow.rotation.x=-Math.PI/2;
 shadow.position.y=-.005;
 shadow.visible=false;
 return shadow;
}

// Read the bottom band of the fitted model once. Wheels may share a mesh with
// the body, so material names and mesh origins are unreliable contact points.
export function tireContacts(root:T.Object3D,size:T.Vector3){
 const corners=Array.from({length:4},()=>new T.Box2());
 const p=new T.Vector3();
 root.traverseVisible(node=>{
  if(!(node instanceof T.Mesh))return;
  const positions=node.geometry.getAttribute('position');
  // Match the pose used by Box3 precise bounds. Static meshes only need the raw buffer.
  const deformed=node instanceof T.SkinnedMesh||node.geometry.morphAttributes.position?.length;
  for(let i=0;i<positions.count;i++){
   if(deformed)node.getVertexPosition(i,p);
   else p.fromBufferAttribute(positions,i);
   p.applyMatrix4(node.matrixWorld);
   if(p.y>size.y*.038||Math.abs(p.z)<size.z*.23||Math.abs(p.x)<size.x*.1)continue;
   const box=corners[(p.x>0?2:0)+(p.z>0?1:0)];
   box.min.x=Math.min(box.min.x,p.x);box.min.y=Math.min(box.min.y,p.z);
   box.max.x=Math.max(box.max.x,p.x);box.max.y=Math.max(box.max.y,p.z);
  }
 });
 return corners.filter(b=>!b.isEmpty()&&b.max.x-b.min.x<size.x*.28).map(b=>b.getCenter(new T.Vector2()));
}

// Body occlusion and the four tire patches share one texture and draw call.
// Positive texture Y points toward world -Z after rotating the ground plane.
export function fitContactShadow(shadow:ReturnType<typeof makeContactShadow>,root:T.Object3D,size:T.Vector3,software:boolean){
 const contacts=tireContacts(root,size);
 const texture=shadow.material.map as T.DataTexture;
 const pixels=texture.image.data!;
 shadow.scale.set(size.x*spread,size.z*spread,1);
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const x=((i+.5)/width-.5)*spread,z=(.5-(j+.5)/height)*spread;
  const falloff=(x/.58)**4+(z/.57)**4;
  let alpha=(software?.54:.485)*(1-T.MathUtils.smoothstep(falloff,0,1))**2;
  for(const contact of contacts){
   const dx=(x-contact.x/size.x)/.058,dz=(z-contact.y/size.z)/.105;
   alpha+=.74*Math.exp(-(dx*dx+dz*dz)*1.5);
  }
  const offset=(j*width+i)*4;
  pixels[offset]=pixels[offset+1]=pixels[offset+2]=255;
  pixels[offset+3]=Math.round(255*Math.min(alpha,.91));
 }
 texture.needsUpdate=true;
 shadow.visible=true;
}
