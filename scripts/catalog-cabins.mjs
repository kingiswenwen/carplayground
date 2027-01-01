import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {detailFrame} from './catalog-details.mjs';

// Empty export shells with a +X nose. Specify the measured endpoints of
// the glazing and cabin instead of scaling the whole car or its wheelbase.
// y is the window sill, h the usable height above it, w half the cabin width.
export function fitCabin(doc,scene,{dash,front,rear,shelf,w,y,h,cloth,seat=[.059,.068,.081],driver=1,existingWheel=false,parcel=0}){
 const {add}=detailFrame(doc,scene);
 const pad=(x,dy,z,dx,height,d,r,tilt=0)=>new RoundedBoxGeometry(dx,height,d,1,r)
  .rotateZ(tilt).translate(x,y+dy,z);
 const span=dash-shelf,mid=(dash+shelf)/2,half=w*.49;
 const trim=[
  pad(mid,-72,0,span,14,w*2,4),pad(dash-27,-16,0,68,31,w*1.9,9),
  pad(dash-50,1,driver*half,42,15,88,7),pad(front+54,-54,0,157,40,39,6),
  pad((shelf+rear)/2,1,0,rear-shelf+20,14,w*1.79,5),
 ];
 if(parcel){
  // Close the view from the side window into the backs of the tail lamps.
  trim.push(pad(rear-16,parcel-47,0,12,91,1.97*w,3),
   pad((rear+shelf)/2,parcel-4,0,rear-shelf+12,9,1.91*w,3));
 }
 const seats=[pad(rear+38,-42,0,89,26,w*1.72,10),pad(rear,-8,0,31,81,w*1.72,9,.19)];
 const inserts=[];
 for(const s of [-1,1]){
  const z=half*s;
  trim.push(pad(mid,-34,s*(w-5),span,72,12,4),pad(front+34,-17,s*(w-10),112,12,19,4));
  seats.push(pad(front+42,-49,z,107,26,half*1.28,8),pad(front,0,z,26,h*.97,half*1.3,10,.18),
   pad(front-h*.116,h*.571,z,23,h*.29,half*.68,8,.18),pad(rear-10,h*.35,z,24,h*.22,half*.68,8,.19));
  for(const edge of [-1,1])seats.push(pad(front+12,-1,z+edge*half*.51,24,h*.74,18,8,.18));
  inserts.push(pad(front+14,-1,z,9,h*.74,half*.77,4,.18),
   pad(front+46,-36,z,66,9,half*.8,4),pad(rear+16,0,z,9,h*.54,half*.78,4,.19));
 }
 if(!existingWheel){
  const steering=dash-91,z=driver*half;
  const wheel=new T.TorusGeometry(30,3.6,8,32).toNonIndexed().rotateY(Math.PI/2)
   .rotateZ(-.46).translate(steering,y+1,z);
  trim.push(wheel,pad(steering+14,-6,z,39,19,19,6,-.46),pad(steering,1,z,6,8,60,3),
   pad(steering-6,-13,z,6,32,9,3,-.46));
 }
 add('CarTown_Cockpit',trim,[.018,.023,.033],.09,.54);
 add('CarTown_Seats',seats,seat,.04,.64);
 add('CarTown_Upholstery',inserts,cloth,.02,.69);
}
