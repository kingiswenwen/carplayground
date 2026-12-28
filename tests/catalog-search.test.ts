import {describe,it,expect} from 'vitest';
import {content} from '../src/domain/content';
import {arrivals,brandOrigin,filterCatalogue} from '../src/domain/catalog';

describe('world car catalogue',()=>{
 it('finds real cars by Chinese brand, model and unaccented name',()=>{
  expect(filterCatalogue(content.cars,{query:'法拉利'}).every(c=>c.brand==='Ferrari')).toBe(true);
  expect(filterCatalogue(content.cars,{query:'TESLA model 3'}).map(c=>c.model)).toEqual(['Model 3']);
  expect(filterCatalogue(content.cars,{query:'Mercedes AMG GT coupe'}).map(c=>c.model)).toEqual(['GT Coupé']);
 });
 it('combines country, brand and model without returning unrelated cars',()=>{
  expect(filterCatalogue(content.cars,{origin:'德国',query:'RS5'}).map(c=>c.brand)).toEqual(['Audi']);
  expect(filterCatalogue(content.cars,{brand:'Ferrari',origin:'日本'})).toEqual([]);
  expect(filterCatalogue(content.cars,{query:'不存在的车型'})).toEqual([]);
  expect(filterCatalogue(content.cars,{query:'   '})).toEqual(content.cars);
 });
 it('keeps every exact full name and short model visible on the first shelf',()=>{
  for (const car of content.cars) {
   expect(filterCatalogue(content.cars,{query:car.name})[0]?.id,car.name).toBe(car.id);
   expect(filterCatalogue(content.cars,{query:car.model}).slice(0,8),car.model).toContain(car);
  }
 });
 it('distinguishes brand origin from assembly location for every catalogue brand',()=>{
  for(const car of content.cars)expect(brandOrigin(car.brand),car.brand).toBeTruthy();
 });
});

it('keeps the new collection distinct and searchable by body style and local or original names',()=>{
 const latest=content.cars.filter(car=>arrivals.includes(car.id));
 expect(latest).toHaveLength(12);
 expect(arrivals).toEqual(content.cars.slice(-12).map(c=>c.id).reverse());
 for(const name of ['小米SU7','海鸥','Wuling Mini EV','仰望U8','电动皮卡 赛博','CITROEN 2cv','F150','瑞虎8']){
  expect(filterCatalogue(content.cars,{query:name})).toEqual([]);
 }
 for(const [query,id] of [['Bonneville','CAR340'],['雷诺 Clio','CAR274'],['宝马 X1','CAR238']]){
  expect(filterCatalogue(latest,{query}).map(c=>c.id)).toEqual([id]);
 }
 for (const [query,model] of [
  ['普锐斯','普锐斯'], ['A4 旅行车','A4 Avant'], ['Tesla Model 3','Model 3'], ['掀背车 Golf','Golf GTI (Mk8)'],
 ]) expect(filterCatalogue(content.cars,{query}).map(car=>car.model)).toEqual([model]);
});
