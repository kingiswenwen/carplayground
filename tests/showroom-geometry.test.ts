import {expect,it} from 'vitest';
import * as T from 'three';
import {fitRoadVehicle,disposeModel} from '../src/three/model';
import {fitContactShadow,makeContactShadow,tireContacts} from '../src/three/contact-shadow';

it('centres offset Z-axis exports like the rendered side view and grounds each tire',()=>{
 const root=new T.Group(),material=new T.MeshStandardMaterial();
 const body=new T.Mesh(new T.BoxGeometry(2,1,4.65),material);
 body.position.set(14,6,-10);root.add(body);
 for(const x of [-.85,.85])for(const z of [-1.48,1.28]){
  const tire=new T.Mesh(new T.CylinderGeometry(.36,.36,.22,24).rotateZ(Math.PI/2),material);
  tire.position.set(14+x,5.36,-10+z);root.add(tire);
 }
 const box=fitRoadVehicle(root,0),size=box.getSize(new T.Vector3());
 expect(size.x).toBeCloseTo(4.65);
 expect(box.min.y).toBeCloseTo(0);
 const actual=new T.Box3().setFromObject(root,true);
 expect(actual.min.distanceTo(box.min)).toBeLessThan(1e-6);
 expect(actual.max.distanceTo(box.max)).toBeLessThan(1e-6);
 const contacts=tireContacts(root,size);
 expect(contacts).toHaveLength(4);
 for(const pt of contacts){
  expect(pt.x).toBeCloseTo(pt.x<0?-1.48:1.28);
  expect(Math.abs(pt.y)).toBeCloseTo(.85);
 }
 const shadow=makeContactShadow();
 fitContactShadow(shadow,root,size,true);
 const {data,width,height}=(shadow.material.map as T.DataTexture).image;
 const alpha=(x:number,z:number)=>data![4*(Math.floor((.5-z/shadow.scale.y)*height)*width+Math.floor((.5+x/shadow.scale.x)*width))+3];
 for(const pt of contacts)expect(alpha(pt.x,pt.y)).toBeGreaterThan(alpha(0,0));
 expect(alpha(0,0)).toBeGreaterThan(alpha(size.x*.5,size.z*.5));
 disposeModel(root);root.clear();fitContactShadow(shadow,root,size,true);
 for(const pt of contacts)expect(alpha(pt.x,pt.y)).toBeLessThan(alpha(0,0));
 disposeModel(shadow);
});

it('preserves the viewing direction of models already fitted along X',()=>{
 const root=new T.Group();
 root.add(new T.Mesh(new T.BoxGeometry(4,1.6,1.8)));
 fitRoadVehicle(root,Math.PI);
 expect(new T.Vector3(1,0,0).transformDirection(root.matrixWorld).x).toBeCloseTo(-1);
 disposeModel(root);
});

it('uses the rendered pose of skinned cabin parts when locating tire shadows',()=>{
 const root=new T.Group(),size=new T.Vector3(4,2,2);
 const wheel=new T.Mesh(new T.BoxGeometry(.2,.5,.2));
 wheel.position.set(-1.5,.25,.8);
 root.add(wheel);
 // An exported shift boot can have bind-space vertices below the cabin.
 const geo=new T.BoxGeometry(.1,.1,.1).translate(-.5,.05,.8);
 const count=geo.getAttribute('position').count;
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(new Uint16Array(count*4),4));
 const weights=new Float32Array(count*4);
 for(let i=0;i<count;i++)weights[i*4]=1;
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 const boot=new T.SkinnedMesh(geo),bone=new T.Bone();
 boot.add(bone);boot.bind(new T.Skeleton([bone]));root.add(boot);
 bone.position.y=1;
 root.updateMatrixWorld(true);
 const contacts=tireContacts(root,size);
 expect(contacts).toHaveLength(1);
 expect(contacts[0].x).toBeCloseTo(-1.5);
 expect(contacts[0].y).toBeCloseTo(.8);
 boot.skeleton.dispose();disposeModel(root);
});
