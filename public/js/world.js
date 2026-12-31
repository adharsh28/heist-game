// The place the mission happens in. useWorld() switches every module that imports from here to another place.
import * as mumbai from './mumbai.js';
import * as alps from './alps.js';
import * as monaco from './monaco.js';
import * as london from './london.js';
import * as dubai from './dubai.js';
export const WORLDS = { mumbai, alps, monaco, london, dubai };
export let STATIONS, HOUSE, at, heading, curv, pitch, zone, route, GROUND, LIMIT, POLES, World, seaTime, floorAt, tilt, LANES, OPPOSITE, OWN, EDGES, edges, light, lighting, chart, scale, lay, streets, yards, name, water = 0, rocks = null, river = null, level = 0, hand = 1, open = null; // open: land where one can drive anywhere, on both sides of the road. water: up to here the route runs over the sea. river: { edge, far }, open water beside the road. level: how high the water stands. hand: -1 where people drive on the left
export function useWorld(n) { const w = WORLDS[n]; ({ STATIONS, HOUSE, at, heading, curv, pitch, zone, route, GROUND, LIMIT, POLES, World, seaTime, floorAt, tilt, LANES, OPPOSITE, OWN, EDGES, edges, light, lighting, chart, scale, lay, streets, yards } = w); water = w.water ?? 0; rocks = w.rocks ?? null; river = w.river ?? null; level = w.level ?? 0; hand = w.hand ?? 1; open = w.open ?? null; w.enter(); name = n; return w; }
({ STATIONS, HOUSE, at, heading, curv, pitch, zone, route, GROUND, LIMIT, POLES, World, seaTime, floorAt, tilt, LANES, OPPOSITE, OWN, EDGES, edges, light, lighting, chart, scale, lay, streets, yards } = mumbai); name = 'mumbai';
