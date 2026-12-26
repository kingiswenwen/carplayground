import {describe,it,expect} from 'vitest';
import {content} from '../src/domain/content';
import {arrivals,brandOrigin,filterCatalogue} from '../src/domain/catalog';

describe('world car catalogue',()=>{
 it('finds real cars by Chinese brand, model and unaccented name',()=>{
  expect(filterCatalogue(content.cars,{query:'法拉利'}).every(c=>c.brand==='Ferrari')).toBe(true);
  expect(filterCatalogue(content.cars,{query:'TESLA model 3'}).map(c=>c.model)).toEqual(['Model 3']);
  expect(filterCatalogue(content.cars,{query:'audi r8 coupe'}).map(c=>c.model)).toEqual(['R8 Coupé']);
 });
 it('combines country, brand and model without returning unrelated cars',()=>{
  expect(filterCatalogue(content.cars,{origin:'中国',query:'seal'}).map(c=>c.brand)).toEqual(['BYD']);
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
 expect(latest).toHaveLength(71);
 expect(arrivals).toHaveLength(latest.length);
 expect(latest.map(c=>c.id)).toEqual(Array.from({length:71},(_,i)=>'CAR'+(279+i)));
 for (const [query,id] of [
  ['小米SU7','CAR282'], ['海鸥','CAR281'], ['Wuling Mini EV','CAR279'], ['仰望U8','CAR284'],
  ['电动皮卡 赛博','CAR293'], ['CITROEN 2cv','CAR301'], ['F150','CAR296'], ['瑞虎8','CAR307'],
 ]) expect(filterCatalogue(latest,{query}).map(c=>c.id)).toEqual([id]);
 for (const [query,model] of [
  ['杜卡托','Ducato'], ['锋范','City'], ['A4 旅行车','A4 Avant'],
  ['公羊 皮卡','Ram 3500'], ['纳瓦拉','Frontier'], ['起亚 soul','Soul'],
 ]) expect(filterCatalogue(content.cars,{query}).map(car=>car.model)).toEqual([model]);
});
