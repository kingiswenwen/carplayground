import {representativeMissions} from './representative';
import {townMissions} from './town-missions';
export {representativeMissions} from './representative';
export const missions = [...representativeMissions, ...townMissions];
export const getMission = (id: string) => missions.find(mission => mission.id === id);
