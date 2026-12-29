import reviews from '../content/vehicle-review.json';
import {approvedIds,approvedModel,visibleAsset} from '../content/showroom.mjs';
import {releaseSchema} from '../src/domain/content-schema';
import {describe,it,expect,vi} from 'vitest';
import {content,getCar,historicalCarIds,selectableCarIds,getDisplayCar} from '../src/domain/content';
import identities from '../content/vehicle-identities.json';
import {vehicleModels, savedModelCredit} from '../src/domain/vehicle-models';
import {activeCar} from '../src/domain/active-car';
import {key, readTrip} from '../src/game/valley/trip';
describe('production model catalogue identity',()=>{
 it('retains only independently modeled vehicles and excludes retired families from every selectable activity',()=>{
  const removed = new Set([
   'CAR02','CAR04','CAR16','CAR17','CAR20','CAR25','CAR70','CAR83','CAR130','CAR131',
   'CAR42','CAR164','CAR166','CAR176','CAR195','CAR78',
   ...reviews.filter(row=>!row.display).map(row=>row.id),
   ...identities.retired.filter(row=>row.reason.startsWith('quality-')).map(row=>row.id)
  ]);
  expect(reviews).toHaveLength(200);
  expect(content.cars.map(c=>c.id)).toEqual([
    'CAR01','CAR03','CAR07','CAR09','CAR10','CAR14','CAR21','CAR24',
    'CAR48','CAR66','CAR100','CAR105','CAR143','CAR163','CAR178','CAR181',
    'CAR201','CAR205','CAR212','CAR213','CAR228','CAR237','CAR256','CAR340',
  ]);
  expect(content.assets.every(asset=>visibleAsset(asset.id)&&visibleAsset(asset.path))).toBe(true);
  expect(Object.keys(content.speech).every(visibleAsset)).toBe(true);
  expect(content.activities.every(a=>a.carIds.length===content.cars.length)).toBe(true);
  expect(new Set(content.cars.map(c=>c.id))).toEqual(new Set(vehicleModels.map(m=>m.id)));
  for(const id of removed){
   expect(historicalCarIds).toContain(id);
   expect(getCar(id)).toBeUndefined();expect(getDisplayCar(id)).toBeUndefined();
   expect(selectableCarIds([id])).toEqual([]);
   expect(content.activities.every(a=>!a.carIds.includes(id))).toBe(true);
   expect(content.assets.some(a=>new RegExp(id+'(?![0-9])','i').test(a.id))).toBe(false);
  }
 });
 it('counts production families once, independently of mesh, trim, generation and paint',()=>{
  expect(content.cars).toHaveLength(identities.cars.filter(row=>approvedIds.has(row.id)).length);expect(new Set(content.cars.map(c=>c.catalogKey)).size).toBe(content.cars.length);
  for(const row of content.cars){expect(row.productionStatus).toBe('production');expect(row.reference).not.toContain('openai.com');}
  for(const model of vehicleModels)expect(content.cars.some(c=>c.id===model.id)).toBe(true);
 });
 it('rejects renamed copies with another id and prevents model family reclassification',()=>{
  for(const field of ['id','model','catalogKey','productionStatus','reference'] as const){const changed=structuredClone(content);Reflect.set(changed.cars[1],field,field==='id'?'CAR999':field==='productionStatus'?'concept':changed.cars[0][field]);expect(releaseSchema.safeParse(changed).success,field).toBe(false);}
 });
 it('collapses active favorite aliases and skips retired families',()=>{expect(selectableCarIds(['CAR03','CAR51','CAR49','CAR32','CAR33','CAR35','CAR72','CAR78','CAR103'])).toEqual(['CAR03','CAR48']);});
 it('keeps the saved trip destination and original photo attribution when a selected car leaves the gallery',()=>{
  const original = JSON.stringify({model:'CAR216',guest:true,mud:1,next:'H03'});
  const getItem = (name:string) => name===key+'/trip' ? original : name==='carplayground-active-car-v1' ? 'CAR216' : null;
  vi.stubGlobal('localStorage',{getItem});
  try {
   expect(activeCar()).toBe('CAR01');
   expect(readTrip()).toMatchObject({model:'pickup',guest:false,mud:0,next:'H03'});
   expect(readTrip('CAR216')).toEqual(readTrip());
   expect(readTrip('CAR213')).toMatchObject({model:'CAR213',guest:false,mud:0,next:'H03'});
   expect(savedModelCredit('CAR216')?.author).toBeTruthy();
  } finally { vi.unstubAllGlobals(); }
 });
 it('retires the 720S and 750S without assigning their identities to another vehicle',()=>{for(const id of ['CAR04','CAR46']){expect(vehicleModels.some(m=>m.id===id)).toBe(false);expect(getCar(id)).toBeUndefined();}});
 it('keeps old duplicate links in the original family while removing concepts from selection',()=>{
  expect(getCar('CAR51')?.id).toBe('CAR03');expect(getCar('CAR33')).toBeUndefined();expect(getCar('CAR103')).toBeUndefined();expect(getCar('CAR78')).toBeUndefined();expect(getCar('CAR35')).toBeUndefined();expect(getCar('CAR134')).toBeUndefined();
  for(const row of identities.retired){expect(historicalCarIds).toContain(row.id);expect(content.cars.some(c=>c.id===row.id)).toBe(false);if(row.replacement)expect(getCar(row.id)?.id).toBe(approvedIds.has(row.replacement)?row.replacement:undefined);}
 });
});

it('所有在展模型都有逐车实拍对照，换模型后原结论失效',()=>{
 expect(reviews).toHaveLength(identities.cars.length);
 expect(reviews.filter(r=>r.display)).toHaveLength(content.cars.length);
 for(const model of vehicleModels){
  expect(approvedModel(model)).toBe(true);
  expect(approvedModel({...model,sha256:'0'.repeat(64)})).toBe(false);
  expect(approvedModel({...model,playSha256:'0'.repeat(64)})).toBe(false);
  expect(approvedModel({...model,catalogKey:'other/family'})).toBe(false);
  expect(model.source.origin).not.toBe('studio');
 }
 expect(releaseSchema.safeParse(content).success).toBe(true);
});
