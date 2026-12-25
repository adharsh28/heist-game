// The place the mission happens in. useWorld() switches every module that imports from here to another city.
import * as mumbai from './mumbai.js';
export const WORLDS = { mumbai };
export let at, heading, curv, pitch, zone, route, GROUND, LIMIT, POLES, World, seaTime, name;
export function useWorld(n) { const w = WORLDS[n]; ({ at, heading, curv, pitch, zone, route, GROUND, LIMIT, POLES, World, seaTime } = w); name = n; }
useWorld('mumbai');
