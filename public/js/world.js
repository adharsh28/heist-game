// The place the mission happens in. useWorld() switches every module that imports from here to another place.
import * as mumbai from './mumbai.js';
import * as alps from './alps.js';
export const WORLDS = { mumbai, alps };
export let STATIONS, HOUSE, at, heading, curv, pitch, zone, route, GROUND, LIMIT, POLES, World, seaTime, floorAt, tilt, LANES, OPPOSITE, OWN, EDGES, light, lighting, name;
export function useWorld(n) { const w = WORLDS[n]; ({ STATIONS, HOUSE, at, heading, curv, pitch, zone, route, GROUND, LIMIT, POLES, World, seaTime, floorAt, tilt, LANES, OPPOSITE, OWN, EDGES, light, lighting } = w); w.enter(); name = n; return w; }
({ STATIONS, HOUSE, at, heading, curv, pitch, zone, route, GROUND, LIMIT, POLES, World, seaTime, floorAt, tilt, LANES, OPPOSITE, OWN, EDGES, light, lighting } = mumbai); name = 'mumbai';
