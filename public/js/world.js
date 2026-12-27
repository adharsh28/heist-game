// The place the mission happens in. useWorld() switches every module that imports from here to another place.
import * as mumbai from './mumbai.js';
import * as alps from './alps.js';
import * as monaco from './monaco.js';
export const WORLDS = { mumbai, alps, monaco };
export let STATIONS, HOUSE, at, heading, curv, pitch, zone, route, GROUND, LIMIT, POLES, World, seaTime, floorAt, tilt, LANES, OPPOSITE, OWN, EDGES, edges, light, lighting, chart, scale, lay, streets, yards, name, water = 0, rocks = null; // water: up to here the route runs over the sea
export function useWorld(n) { const w = WORLDS[n]; ({ STATIONS, HOUSE, at, heading, curv, pitch, zone, route, GROUND, LIMIT, POLES, World, seaTime, floorAt, tilt, LANES, OPPOSITE, OWN, EDGES, edges, light, lighting, chart, scale, lay, streets, yards } = w); water = w.water ?? 0; rocks = w.rocks ?? null; w.enter(); name = n; return w; }
({ STATIONS, HOUSE, at, heading, curv, pitch, zone, route, GROUND, LIMIT, POLES, World, seaTime, floorAt, tilt, LANES, OPPOSITE, OWN, EDGES, edges, light, lighting, chart, scale, lay, streets, yards } = mumbai); name = 'mumbai';
