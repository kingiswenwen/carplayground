import type {ActivityId} from '../../domain/content-ids';
import type {Cargo, Choice, Control, Family, Road, RoadCheck, Scenario, Stop, Vehicle} from './rules';

export type MissionId = ActivityId | 'D01' | 'D02' | 'D03';
export type Mission = {
  id: MissionId;
  activityId: ActivityId;
  name: string;
  family: Family;
  scenarios: readonly [Scenario, Scenario];
};
export const boards = (base: Scenario, changed: Omit<Partial<Scenario>, 'id'>): Mission['scenarios'] =>
  [base, {...base, ...changed, id: 'variation'}];
export const stop = (id: string, x: number, y: number, title: string, symbol: string, bay?: number): Stop =>
  ({id, x, y, title, symbol, bay});
export const road = (from: string, to: string, details: Partial<Omit<Road, 'id' | 'from' | 'to'>> = {}): Road =>
  ({id: `${from}-${to}`, from, to, ...details});
export const car = (start: string, profile: Vehicle['profile'] = 'short', title = '爱车'): Vehicle =>
  ({id: 'car', title, profile, start});
export const partner = (id: string, start: string, title: string, profile: Vehicle['profile'] = 'touring'): Vehicle =>
  ({id, title, profile, start, appearance: profile === 'short' ? 'CAR11' : 'CAR172'});
export const crate = (id: string, title: string, start: string, goal?: string, symbol = 'box'): Cargo =>
  ({id, title, symbol, start, goal});
export const choice = (id: string, title: string, symbol: string, value?: number): Choice => ({id, title, symbol, value});
export const control = (id: string, title: string, initial: string, options: Choice[], at?: string): Control =>
  ({id, title, initial, options, stop: at});
export const needs = (key: string, equals: string, message: string): RoadCheck =>
  ({kind: 'choice', control: key, equals, message});
