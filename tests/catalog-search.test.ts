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
 it('distinguishes brand origin from assembly location for every catalogue brand',()=>{
  for(const car of content.cars)expect(brandOrigin(car.brand),car.brand).toBeTruthy();
 });
});

it('keeps the new collection distinct and searchable by body style and local or original names',()=>{
 const latest=content.cars.filter(car=>arrivals.includes(car.id));
 expect(latest).toHaveLength(40);
 expect(arrivals).toHaveLength(latest.length);
 expect(latest.every(car=>car.brand!=='BYD')).toBe(true);
 for (const [query,model] of [
  ['杜卡托','Ducato'], ['锋范','City'], ['旅行车','A4 Avant'],
  ['公羊 皮卡','Ram 3500'], ['纳瓦拉','Frontier'], ['起亚 soul','Soul'],
 ]) expect(filterCatalogue(latest,{query}).map(car=>car.model)).toEqual([model]);
});
