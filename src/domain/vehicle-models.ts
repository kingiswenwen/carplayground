import {approvedModel} from '../../content/showroom.mjs';
import models from '../../content/vehicle-models.json' with {type:'json'};

// An absent record means pictures only. Never substitute a generic car mesh.
export type VehicleModelSpec={id:string;catalogKey?:string;file:string;bytes:number;sha256:string;playFile?:string;playBytes?:number;playSha256?:string;preservePaint?:boolean;color:string;rotationY:number;paintMaterials:string[];lampMaterials:string[];excludedNodes:string[];recalculateNormals:boolean;source:{origin?:string;designSha256?:string;title:string;author:string;authorUrl:string;url:string;license:string;licenseUrl:string;mirror?:string;modifications:string}};
export const vehicleModels:VehicleModelSpec[]=models.filter(approvedModel);
export function vehicleModel(carId:string){return vehicleModels.find(model=>model.id===carId);}

// Saved photos keep their original attribution even when the mesh leaves the showroom.
export function savedModelCredit(carId:string){return models.find(model=>model.id===carId)?.source;}
