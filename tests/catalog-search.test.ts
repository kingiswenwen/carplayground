import {describe,it,expect} from 'vitest';
import {content} from '../src/domain/content';
import {arrivals,brandOrigin,filterCatalogue} from '../src/domain/catalog';

describe('world car catalogue',()=>{
 it('finds real cars by Chinese brand, model and unaccented name',()=>{
  expect(filterCatalogue(content.cars,{query:'保时捷'}).map(c=>c.model)).toEqual(['911 GT3 RS','718 Cayman']);
  expect(filterCatalogue(content.cars,{query:'AUDI a6'}).map(c=>c.model)).toEqual(['A6']);
  expect(filterCatalogue(content.cars,{query:'Mercedes AMG GT coupe'}).map(c=>c.model)).toEqual(['GT Coupé']);
 });
 it('combines country, brand and model without returning unrelated cars',()=>{
  expect(filterCatalogue(content.cars,{origin:'德国',query:'A6'}).map(c=>c.brand)).toEqual(['Audi']);
  expect(filterCatalogue(content.cars,{brand:'Porsche',origin:'日本'})).toEqual([]);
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
 for(const name of ['小米SU7','海鸥','Wuling Mini EV','仰望U8','电动皮卡 赛博','CITROEN 2cv','F150','瑞虎8','普锐斯','A4 旅行车','Tesla Model 3','法拉利','RS5','宝马 X1','雷诺 Clio']){
  expect(filterCatalogue(content.cars,{query:name})).toEqual([]);
 }
 for(const [query,id] of [['Bonneville','CAR340'],['日产 奇骏','CAR213'],['宝马 E39','CAR237']]){
  expect(filterCatalogue(latest,{query}).map(c=>c.id)).toEqual([id]);
 }
 for (const [query,model] of [
  ['奇骏','奇骏'], ['雪佛兰 电动皮卡','Silverado EV'], ['奥迪 A6','A6'], ['掀背车 Golf','Golf GTI (Mk8)'],
 ]) expect(filterCatalogue(content.cars,{query}).map(car=>car.model)).toEqual([model]);
});
