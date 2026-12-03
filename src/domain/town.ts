import {content} from './content';

// Map the existing bookmarks and stored activity IDs to the town locations.
export const townPlaces = [
  {id:'showroom', name:'车展大厅', invitation:'走近一点，发现小车的秘密', action:'看一看', symbol:'car', color:'sage', activities:['E01','E02','E03','C01'], x:25, y:29},
  {id:'parking', name:'停车广场', invitation:'给每一辆小车，找一个家', action:'停一停', symbol:'garage', color:'coral', activities:['M01','M02','M03','M04','L03'], x:77, y:29},
  {id:'workshop', name:'修车与搭建工坊', invitation:'搭一搭，转一转，再试一次', action:'搭一搭', symbol:'tool', color:'ochre', activities:['T04','T01','T02','T03','H02'], x:24, y:59},
  {id:'wash', name:'泡泡洗车屋', invitation:'你洗好啦，就轮到我啦', action:'擦一擦', symbol:'sponge', color:'teal', activities:['H03','L02'], x:77, y:59},
  {id:'park', name:'出游科学公园', invitation:'带上好奇心，去试试为什么', action:'试一试', symbol:'tree', color:'green', activities:['S01','S02','S03','P01','L01','H01'], x:25, y:92},
  {id:'studio', name:'故事画室', invitation:'小车的故事，由你接着画', action:'画一画', symbol:'palette', color:'lilac', activities:['A02','C02','C03','A01'], x:77, y:92},
] as const;
export type TownPlace = typeof townPlaces[number];
export type TownId = TownPlace['id'];
export const townIds: readonly string[] = townPlaces.map(place=>place.id);
export function getTownPlace(id:string) {return townPlaces.find(place=>place.id===(id==='travel'?'park':id));}
export function activityPlace(id:string) {return townPlaces.find(place=>(place.activities as readonly string[]).includes(id))!;}
export function activityHref(id:string,carId:string) {
  const activity=content.activities.find(a=>a.id===id)!;
  return `#/play/${id}?car=${activity.carIds.includes(carId)?carId:activity.carIds[0]}`;
}
