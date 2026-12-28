// The plan of the auction house Harcourt & Vane. hall.js walks on it and builds the rooms from it.
// Metres, seen from the middle of the house at street level: x towards the river (the front), y up, z westwards along the road.
export const DECK = [-4, .6, 5.2], ROOM = [3.3, 4.1, 3.2]; // height of the three floors, and of the rooms on them
export const X = 14.2, Z = 31.7; // half the depth and half the length of the house, inside
// Rooms: name: [floor, x0, x1, z0, z1, what floor, walls and ceiling look like, light]
export const ROOMS = {
  entrance: [1, 4, X, -7, 7, 'marble', 'stucco', 'white', 1], cloak: [1, 4, X, -14, -7, 'wood', 'green', 'white', .8], gallery: [1, -4, 4, -14, 9, 'marble', 'green', 'white', 1], viewing: [1, -4, X, -Z, -14, 'carpet', 'blue', 'white', 1], saleroom: [1, -7, X, 9, Z, 'carpet', 'red', 'white', 1.1],
  service: [1, -X, -4, -18, 9, 'lino', 'plain', 'tiles', .7], bay: [1, -X, -4, -Z, -18, 'concrete', 'brick', 'tiles', .7], runners: [1, -X, -7, 9, Z, 'lino', 'plain', 'tiles', .7],
  power: [0, -X, 8, -Z, -20, 'concrete', 'brick', 'tiles', .55], stairs: [0, -X, -8, -20, 9, 'lino', 'plain', 'tiles', .6], staff: [0, -8, 8, -20, -10, 'lino', 'plain', 'tiles', .7], cameras: [0, -8, 8, -10, -2, 'lino', 'plain', 'tiles', .4], store: [0, -8, 8, -2, 9, 'concrete', 'brick', 'tiles', .55], guards: [0, -X, -2, 9, 24, 'lino', 'steel', 'tiles', .8], strong: [0, -2, 8, 9, 24, 'steel', 'steel', 'tiles', .9],
  landing: [2, -X, -8, -Z, Z, 'wood', 'green', 'white', .7], archive: [2, -8, X, -Z, -20, 'wood', 'plain', 'white', .6], payments: [2, -8, X, -20, -6, 'wood', 'green', 'white', .8], director: [2, -8, X, -6, 9, 'wood', 'panel', 'white', .8], lounge: [2, -8, X, 9, Z, 'carpet', 'panel', 'white', .8],
};
// Openings: [floor, x0, z0, x1, z1, name of the door or nothing]. A door with a name can be shut.
export const HOLES = [
  [1, X, -1.5, X, 1.5, 'front'], [1, 4, -1.7, 4, 1.7], [1, 7.4, -7, 9.4, -7], [1, -1.6, -14, 1.6, -14], [1, -2, 9, 2, 9], [1, -4, 3, -4, 4.4, 'service'], [1, -9.6, -18, -7.6, -18], [1, -11, 9, -9.4, 9], [1, -7, 26.4, -7, 27.8, 'stage'], [1, -X, -26.8, -X, -22.2, 'dock'], [1, -X, 7, -X, 8.3, 'staff'], [1, -4, -28, -4, -26.6, 'art'],
  [0, -10.6, -20, -9.2, -20], [0, -8, -16, -8, -14.6], [0, -8, -7, -8, -5.7, 'camera'], [0, -8, 3, -8, 4.4], [0, -10.6, 9, -9, 9, 'secure'], [0, -2, 15.4, -2, 17.6, 'vault'],
  [2, -8, -25, -8, -23.4], [2, -8, -13.6, -8, -12.3, 'pay'], [2, -8, .4, -8, 1.8], [2, -8, 18, -8, 20], [2, -X, 24, -X, 25.4, 'window'],
];
// Stairs: [lower floor, x0, x1, z0, z1, direction]: 1 climbs with z
export const STAIRS = [[0, -13.7, -11.3, -16, -7, 1], [1, -13.7, -11.3, -3.4, 5.6, 1]];
// Extra walls: [floor, x0, z0, x1, z1, kind]. r = railing, u = under the stairs
export const MORE = [[1, -11.3, -16, -11.3, -7, 'r'], [1, -X, -16, -11.3, -16, 'r'], [2, -11.3, -3.4, -11.3, 5.6, 'r'], [2, -X, -3.4, -11.3, -3.4, 'r'], [0, -11.3, -15.8, -11.3, -11.4, 'r'], [1, -11.3, -3.2, -11.3, 1.2, 'r'], [0, -11.3, -11.4, -11.3, -7, 'u'], [0, -X, -7, -11.3, -7, 'u'], [1, -11.3, 1.2, -11.3, 5.6, 'u'], [1, -X, 5.6, -11.3, 5.6, 'u']];
// Things in the way: [floor, x0, x1, z0, z1, height, kind]
const row = (z, a, b) => [1, a, b, z, z + .7, .92, 'chairs'];
export const THINGS = [
  // entrance: the desk where bags are searched, the arch, a round sofa
  [1, 10.4, 11.4, 2.2, 5.2, 1.05, 'desk'], [1, 10.7, 11.1, -1.75, -1.35, 2.3, 'arch'], [1, 10.7, 11.1, 1.35, 1.75, 2.3, 'arch'], [1, 6, 7.6, -5.4, -3.8, .5, 'sofa'], [1, 5, 5.7, 5.4, 6.1, 1.4, 'plant'], [1, 5, 5.7, -6.2, -5.5, 1.4, 'plant'],
  [1, 5.2, 12.6, -11.2, -10.5, 1.05, 'counter'], [1, 4.4, 13.6, -13.7, -12.9, 1.9, 'coats'],
  // gallery: statues and a bench
  [1, -3.4, -2.5, -10.4, -9.5, 2.1, 'statue'], [1, 2.5, 3.4, -10.4, -9.5, 2.1, 'statue'], [1, -.8, .8, -4.4, -3.4, .46, 'bench'], [1, -3.4, -2.5, 6.4, 7.3, 2.1, 'statue'], [1, 2.5, 3.4, 6.4, 7.3, 2.1, 'statue'],
  // viewing room: the glass case with the stone, and other lots
  [1, 5, 6.4, -23.6, -22.2, 1.0, 'case'], [1, 0, 1.1, -28.6, -27.5, 1.0, 'lot'], [1, 0, 1.1, -19, -17.9, 1.0, 'lot'], [1, 11, 12.1, -28.6, -27.5, 1.0, 'lot'], [1, 11, 12.1, -19, -17.9, 1.0, 'lot'], [1, 12.6, 13.8, -24.4, -21.6, .95, 'bar'], [1, -2.4, -1.4, -23.8, -22, .46, 'bench'],
  // saleroom
  ...[13, 14.7, 16.4, 18.1, 19.8, 21.5].flatMap(z => [row(z, -4.8, 2), row(z, 4, 10.8)]), [1, 2.2, 3.8, 28.4, 29.6, 1.35, 'rostrum'], [1, 5.6, 6.8, 28.2, 29.2, 1.0, 'stand'], [1, 12.4, 13.4, 14, 24, .95, 'phones'], [1, -3, 1, 28.8, 29.5, .95, 'clerks'], [1, 8.2, 9, 10, 10.6, 1.0, 'paddles'],
  // behind the scenes
  [1, -13.9, -12.6, 12, 22, 1.9, 'shelves'], [1, -9, -7.5, 13, 18, .95, 'table'], [1, -5.4, -4.2, -16, -10, 1.9, 'shelves'], [1, -13.6, -11, -31.2, -29, 1.7, 'crates'], [1, -6.4, -4.4, -24, -21, 1.4, 'crates'], [1, -5.2, -4.2, -2, 1, .95, 'table'], [1, -8.4, -5, -31.2, -30, 1.7, 'crates'],
  // basement
  [0, -13.9, -12.9, -30, -22, 2, 'switches'], [0, -4, -.6, -28.4, -25.6, 1.7, 'generator'], [0, 6.2, 7.4, -30, -25, 2, 'exchange'], [0, 1.4, 2.8, -31, -30, 1.6, 'tank'], [0, 7, 7.8, -19, -11, 2, 'lockers'], [0, -5, -1, -15.6, -14.8, .46, 'bench'], [0, -5, 3, -10.9, -10.2, 2, 'lockers'], [0, 4.4, 5.4, -9, -3, .8, 'screens'], [0, -7.4, -6.5, -9.8, -8.2, 2, 'rack'], [0, -5, 6, 1, 2.2, 2, 'shelves'], [0, -5, 6, 5, 6.2, 2, 'shelves'], [0, -7.4, -5.6, -1.6, .2, 1.4, 'crates'], [0, -13.8, -12.8, 12, 16, .8, 'watch'], [0, -13.8, -12.8, 20, 23, 2, 'lockers'], [0, 5.4, 7.8, 10, 12.4, 1.9, 'boxes'], [0, 5.4, 7.8, 20.6, 23, 1.9, 'boxes'], [0, 3.4, 4.6, 15.9, 17.1, .9, 'plinth'],
  // upstairs
  [2, -4, 10, -29.6, -28.6, 2, 'books'], [2, -4, 10, -26.2, -25.2, 2, 'books'], [2, -4, 10, -22.8, -21.8, 2, 'books'], [2, 2, 3.2, -15, -11.4, .78, 'pc'], [2, 7, 8.2, -15, -11.4, .78, 'pc'], [2, 13, 13.9, -19, -8, 2, 'books'], [2, 6, 7.4, -.6, 3.4, .8, 'desk2'], [2, 13.2, 13.9, -5, 8, 2, 'books'], [2, -3, -1, 4.6, 6, .5, 'sofa'], [2, 1, 3.4, 13, 14.4, .5, 'sofa'], [2, 1, 3.4, 24.6, 26, .5, 'sofa'], [2, 1.4, 3, 17.6, 20.6, .45, 'low'], [2, 11.6, 12.6, 12, 18, 1.1, 'bar'],
];
export const CASE = [5.7, DECK[1] + 1.32, -22.9], STAND = [6.2, DECK[1] + 1.3, 28.7], PLINTH = [4, DECK[0] + 1.2, 16.5]; // where the stone lies: on show, on the stand beside the auctioneer, in the strongroom
