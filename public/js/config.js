// All tunable numbers live here.
export const CREW = {
  kabir: { name: 'Kabir', role: 'Leader', line: 'Plans the job and keeps the crew alive.', perk: 'Takes 20% less damage', armour: .8 },
  arjun: { name: 'Arjun', role: 'Hacker', line: 'Opens any electronic lock, if someone gets him close enough.', perk: 'Hacks twice as fast', hack: 2 },
  dev: { name: 'Dev', role: 'Driver', line: 'Fastest hands on four wheels.', perk: 'Every car is faster', drive: 1.09 },
  vikram: { name: 'Vikram', role: 'Fighter', line: 'Built like a door. Opens them too.', perk: 'Punches 60% harder', punch: 1.6 },
  sameer: { name: 'Sameer', role: 'Climber', line: 'Light, quick and never where you aimed.', perk: 'Jumps further, runs faster', run: 1.15, leap: 1.35 },
  zoya: { name: 'Zoya', role: 'Rider', line: 'Nobody has caught her on a bike yet.', perk: 'Every bike is faster', ride: 1.1 },
  meera: { name: 'Meera', role: 'Medic', line: 'Gets people back on their feet under fire.', perk: 'Rescues and revives twice as fast', heal: 2 },
  tara: { name: 'Tara', role: 'Sharpshooter', line: 'Does not waste a bullet.', perk: 'Shots do 50% more damage', shot: 1.5 },
};
// w,l: half sizes. seat: [x, hip height, z], x is positive to the left. The first seat drives.
const car = (glb, o) => ({ glb, w: .92, l: 2.28, h: 1.46, r: .33, vmax: 44, acc: 8.5, hp: 100, seats: [[-.4, .5, .1], [.4, .5, .1], [-.4, .5, -.85], [.4, .5, -.85]], ...o });
export const VEHICLES = {
  // the garage: what players can take along (see GARAGE)
  coupe: car('red_coupe', { w: 1.05, l: 2.3, h: 1.15, r: .38, vmax: 57, acc: 12.5, hp: 130, seats: [[-.4, .2, -.12], [.4, .2, -.12]], open: 1, label: 'sports car' }),
  bike: { glb: 'blue_bike', bike: 1, w: .42, l: 1.05, h: 1.4, r: .32, vmax: 61, acc: 15, hp: 60, seats: [[0, .9, -.27], [0, 1.0, -.62]], open: 1, label: 'motorbike' },
  rally: car('hatchback', { w: .87, l: 1.92, h: 1.5, r: .32, vmax: 50, acc: 11.5, hp: 125, grip: 1.18, seats: [[-.38, .6, .02], [.38, .6, .02], [-.36, .6, -.8], [.36, .6, -.8]], label: 'hatchback' }),
  suv: car('escort_suv', { w: .97, l: 2.35, h: 1.85, r: .4, vmax: 52, acc: 10.5, hp: 200, mass: 1.7, seats: [[-.42, .72, .25], [.42, .72, .25], [-.42, .72, -.75], [.42, .72, -.75]], label: 'SUV' }),
  crewvan: car('van', { w: .95, l: 2.33, h: 2.08, r: .35, vmax: 45, acc: 8.5, hp: 240, mass: 1.9, seats: [[-.42, .75, .75], [.42, .75, .75], [-.4, .75, -.3], [.4, .75, -.3]], label: 'van' }),
  pickup: car('pickup', { w: .98, l: 2.7, h: 1.9, r: .42, vmax: 50, acc: 10, hp: 230, mass: 2, seats: [[-.42, .8, .12], [.42, .8, .12], [-.4, .8, -.42], [.4, .8, -.42]], label: 'pickup' }),
  cargo: { glb: 'cargo_truck', heavy: 1, w: 1.1, l: 3.5, h: 3.05, r: .47, vmax: 41, acc: 6.4, hp: 520, mass: 5, seats: [[-.52, 1.18, 2.12], [.52, 1.18, 2.12]], label: 'cargo truck' },
  rickshaw: { glb: 'rickshaw', w: .66, l: 1.4, h: 1.76, r: .23, vmax: 32, acc: 8.5, hp: 75, mass: .6, grip: 1.3, seats: [[0, .62, .28], [-.28, .66, -.62], [.28, .66, -.62]], open: 1, label: 'auto-rickshaw' },
  speedboat: { glb: 'speedboat', boat: 1, w: 1.25, l: 3.7, h: 1.3, r: 1, vmax: 32, acc: 8, hp: 170, seats: [[-.42, .62, -.12], [.42, .62, -.12], [-.45, .62, -2.1], [.45, .62, -2.1]], open: 1, label: 'speedboat' },
  jetski: { glb: 'jetski', boat: 1, bike: 1, w: .6, l: 1.6, h: 1.2, r: 1, vmax: 35, acc: 11, hp: 65, seats: [[0, .88, -.35], [0, .88, -.9]], open: 1, label: 'jet ski' },
  policeboat: { glb: 'police_boat', boat: 1, police: 1, w: 1.5, l: 4.7, h: 2.4, r: 1, vmax: 34, acc: 8.5, hp: 170, mass: 1.6, seats: [[-.45, .98, -.25], [.45, .98, -.25], [-.8, .8, -2.9], [.8, .8, -2.9]], label: 'police boat' },
  hatch: car('hatchback', { w: .87, l: 1.92, h: 1.5, r: .32, vmax: 41, seats: [[-.38, .6, .02], [.38, .6, .02], [-.36, .6, -.8], [.36, .6, -.8]], label: 'hatchback' }), van: car('van', { l: 2.33, h: 2.08, r: .35, vmax: 39, acc: 7, hp: 130, seats: [[-.42, .75, .75], [.42, .75, .75], [-.4, .75, -.3], [.4, .75, -.3]], label: 'van' }),
  escort: car('escort_suv', { w: .99, l: 2.35, h: 1.85, r: .4, vmax: 54, acc: 11, hp: 120, seats: [[-.42, .72, .25], [.42, .72, .25], [-.42, .72, -.75], [.42, .72, -.75]], label: 'escort SUV' }),
  policesuv: car('police_suv', { w: .99, l: 2.35, h: 1.85, r: .4, vmax: 55, acc: 11.5, hp: 110, police: 1, seats: [[-.42, .72, .25], [.42, .72, .25], [-.42, .72, -.75], [.42, .72, -.75]], label: 'police SUV' }),
  policecar: car('police_sedan', { vmax: 57, acc: 12, hp: 95, police: 1, label: 'police car' }),
  // what stands and drives about in the cities. Anybody can take one.
  saloon: car('saloon', { vmax: 46, acc: 9.5, hp: 110, seats: [[-.4, .5, .02], [.4, .5, .02], [-.4, .5, -.9], [.4, .5, -.9]], label: 'saloon car' }),
  cab: car('cab', { h: 1.8, r: .35, vmax: 40, acc: 7.6, hp: 150, mass: 1.4, seats: [[-.4, .62, .3], [.4, .62, .3], [-.4, .62, -.85], [.4, .62, -.85]], label: 'black cab' }),
  taxi: car('taxi', { w: .87, l: 1.92, h: 1.5, r: .32, vmax: 40, acc: 8, grip: 1.12, seats: [[-.38, .6, .02], [.38, .6, .02], [-.36, .6, -.8], [.36, .6, -.8]], label: 'taxi' }),
  bus: { glb: 'bus', heavy: 1, w: 1.24, l: 5.3, h: 3.05, r: .48, vmax: 30, acc: 4.6, hp: 560, mass: 6, seats: [[-.72, 1.25, 4.1], [.72, 1.25, 2.6], [-.72, 1.25, 1.2], [.72, 1.25, 1.2]], label: 'bus' },
  decker: { glb: 'decker', heavy: 1, w: 1.24, l: 5.3, h: 4.3, r: .48, vmax: 28, acc: 4.4, hp: 620, mass: 7, seats: [[-.72, 1.25, 4.1], [.72, 1.25, 2.6], [-.72, 1.25, 1.2], [.72, 1.25, 1.2]], label: 'double-decker bus' },
  scooter: { glb: 'scooter', bike: 1, w: .36, l: .75, h: 1.25, r: .215, vmax: 30, acc: 9, hp: 40, mass: .2, grip: 1.25, seats: [[0, .78, -.16], [0, .82, -.46]], open: 1, label: 'scooter' },
  prisonvan: car('van', { l: 2.33, h: 2.08, r: .35, vmax: 40, acc: 7, hp: 170, police: 1, seats: [[-.42, .75, .75], [.42, .75, .75], [-.4, .75, -.3], [.4, .75, -.3]], label: 'prison van' }),
  truck: { glb: 'armoured_truck', w: 1.3, l: 5.6, h: 4, r: .52, vmax: 34, acc: 4.2, hp: 900, truck: 1, seats: [[-.55, 1.62, 5.1], [.55, 1.62, 5.1]], label: 'truck' },
  train: { glb: 'train_engine', w: 1.46, l: 47, h: 4, r: .46, vmax: 30, acc: 1, hp: 9999, truck: 1, train: 1, seats: [[-.5, 2.1, 7.2], [.5, 2.1, 7.2]], label: 'train' },
  limo: { glb: 'escort_suv', w: .99, l: 2.35, h: 1.85, r: .4, vmax: 48, acc: 9, hp: 330, mass: 2.2, seats: [[-.42, .72, .25], [.42, .72, .25], [-.42, .72, -.75], [.42, .72, -.75]], label: 'limousine' },
  hall: { glb: null, w: 14.5, l: 32, h: 11, r: .4, vmax: 0, acc: 0, hp: 9999, truck: 1, train: 1, hall: 1, seats: [], label: 'auction house' }, // not a vehicle, but people walk about in it the same way
  // the freight plane of month 5, and what stands in it and around it
  freighter: { glb: 'freighter', w: 2.6, l: 19, h: 12, r: .62, vmax: 95, acc: 2, hp: 9999, truck: 1, train: 1, plane: 1, seats: [[.55, 2.62, 13.35], [-.55, 2.62, 13.35]], label: 'plane' },
  buggy: { glb: 'buggy', w: .98, l: 1.72, h: 1.62, r: .43, vmax: 54, acc: 12.5, hp: 140, mass: .9, grip: 1.15, sand: 1, seats: [[.38, .5, .12], [-.38, .5, .12], [.36, .62, -.72], [-.36, .62, -.72]], open: 1, label: 'dune buggy' },
  tug: { glb: 'tug', w: .85, l: 1.55, h: 1.7, r: .36, vmax: 22, acc: 7, hp: 190, mass: 2.6, seats: [[0, .78, -.35]], open: 1, label: 'baggage tug' },
  ship: { glb: 'cruise_ship', w: 8.5, l: 59, h: 22, r: .46, vmax: 11, acc: 1, hp: 9999, truck: 1, train: 1, ship: 1, seats: [[0, 9.42, 28.1]], label: 'ship' },
};
// The five places a crew vehicle can take. Each player's own vehicle is built into one of them.
export const SLOTS = ['red', 'graphite', 'bluebike', 'yellowbike', 'fifth'];
// what drives about in each place, always in the same order, so that all players have the same cars
export const TRAFFIC = { dubai: ['suv', 'saloon', 'hatch', 'suv', 'van', 'saloon', 'bus', 'suv', 'saloon', 'pickup', 'hatch', 'saloon'], london: ['hatch', 'cab', 'saloon', 'van', 'decker', 'cab', 'suv', 'hatch', 'saloon', 'cab', 'decker', 'van'], mumbai: ['taxi', 'hatch', 'rickshaw', 'bus', 'taxi', 'saloon', 'scooter', 'taxi', 'rickshaw', 'suv', 'scooter', 'van'], monaco: ['saloon', 'hatch', 'van', 'suv', 'scooter', 'saloon', 'bus', 'hatch', 'saloon', 'scooter', 'suv', 'hatch'], alps: ['hatch', 'suv', 'van', 'saloon', 'bus', 'hatch', 'suv', 'saloon', 'hatch', 'van', 'suv', 'saloon'] };
export const MOORED = ['m0', 'm1', 'm2', 'm3', 'm4']; // the same for boats
export const PAINT = [0xb3170f, 0x39424a, 0x1450b8, 0xe0a010, 0xe9e8e2, 0x14663c, 0xd4540f, 0x101214], PAINT_NAMES = ['Red', 'Graphite', 'Blue', 'Yellow', 'White', 'Green', 'Orange', 'Black'];
export const GARAGE = {
  coupe: { kind: 'coupe', name: 'Sports car', text: 'The fastest car, and the lowest. Slides well, breaks easily.' },
  bike: { kind: 'bike', name: 'Motorbike', text: 'Fits through every gap and pulls up to anything. One hard crash and you are on the road.' },
  hatch: { kind: 'rally', name: 'Hatchback', text: 'Small, quick and sticks to the road. Nobody looks at it twice.' },
  suv: { kind: 'suv', name: 'SUV', text: 'Four seats and thick doors. Good for pushing police cars aside.' },
  van: { kind: 'crewvan', name: 'Van', text: 'Carries the whole crew. Slow away from the lights, hard to stop.' },
  pickup: { kind: 'pickup', name: 'Pickup', text: 'Steel bumper and big wheels. Drives straight through trouble.' },
  cargo: { kind: 'cargo', name: 'Cargo truck', text: 'Five tonnes. A roadblock is only a suggestion.' },
  rickshaw: { kind: 'rickshaw', name: 'Auto-rickshaw', text: 'Three wheels, no doors, turns on a coin. For crews with a sense of humour.' },
};
export const BOATS = { speedboat: { kind: 'speedboat', name: 'Speedboat', text: 'Four seats and two engines.' }, jetski: { kind: 'jetski', name: 'Jet ski', text: 'Faster and smaller. Two seats, no cover.' } };
// Safe houses: three for every mission. s = place along the road, x = its near wall; end = it closes off the road.
export const SAFES = {
  flight: [{ id: 'creek', name: 'Boat yard at the creek', s: 8067, x: 14.6, y: .12, text: 'A shed where wooden dhows are repaired, just behind the Garhoud Bridge.', plus: 'The shortest way from the airport', minus: 'The first place Rane will search' },
    { id: 'satwa', name: 'Satwa car workshop', s: 9900, x: 190, y: .12, street: 1, text: 'A paint shop behind the towers of Sheikh Zayed Road.', plus: 'Low houses and narrow streets, bad for a helicopter', minus: 'Far from the desert if you come by parachute' },
    { id: 'marsa', name: 'Marasi laundry', s: 13250, x: 150, y: .12, street: 1, text: 'A hotel laundry with a deep loading bay, near the boulevard.', plus: 'Many ways in and out', minus: 'One street from a police station' },
    { id: 'camp', name: 'Camel farm', s: 18600, x: 14.6, y: .02, text: 'Stables and a hay store beside Al Qudra Street.', plus: 'Close to where the plane passes over the dunes', minus: 'You can be seen from every crest' },
    { id: 'qudra', name: 'Desert garage', s: 20860, end: 1, text: 'A garage for old dune buggies where the road ends in the sand.', plus: 'No streets, no cameras, nobody around', minus: 'The longest way by road' }],
  auction: [{ id: 'savoy', name: 'Print shop on Savoy Hill', s: 5560, x: 59.6, y: .12, street: 1, text: 'A closed printing shop behind the Strand.', plus: 'Two minutes from the auction house', minus: 'Every camera in the Strand knows your cars' },
    { id: 'pimlico', name: 'Pimlico garage', s: 8820, x: 9.6, y: .12, text: 'A taxi garage on Grosvenor Road, right beside the river.', plus: 'You can leave the boat and walk in', minus: 'On the main road, where the police drive past' },
    { id: 'tachbrook', name: 'Marsham Street stable', s: 7440, x: 59.6, y: .12, street: 1, text: 'An old brewery stable behind Millbank.', plus: 'Quiet streets all around it', minus: 'A police station is not far away' },
    { id: 'cheyne', name: 'Houseboat at Chelsea Reach', s: 11420, end: 1, from: -44, text: 'A black barge at the end of Cheyne Walk. The engine is warm.', plus: 'Come by road or by water', minus: 'The longest way, under eleven bridges' }],
  truck: [{ id: 'haji', name: 'Haji Ali garage', s: 6700, x: 28.5, text: 'A taxi workshop halfway along the coast road.', plus: 'Shortest way home', minus: 'The police are right behind you. Lose them first' },
    { id: 'worli', name: 'Worli fishing shed', s: 10900, x: 28.5, text: 'A net store in the fishing village, just before the Sea Link.', plus: 'No bridge to cross', minus: 'Few places to shake off the police' },
    { id: 'khetwadi', name: 'Khetwadi print shop', s: 2340, x: 185.4, street: 1, text: 'An old printing house on JSS Road, deep in the city.', plus: 'Lanes and markets all around it', minus: 'You have to turn back towards the truck route' },
    { id: 'tardeo', name: 'Tardeo cold store', s: 6180, x: 66.4, street: 1, text: 'An ice store on Lala Lajpat Rai Marg, one street behind the coast road.', plus: 'Side streets on every side', minus: 'The whole Worli police pass by here' },
    { id: 'mahim', name: 'Bandra sail loft', s: 15300, x: 185.4, street: 1, text: 'A sailmaker’s loft on SV Road, behind the far end of the Sea Link.', plus: 'Away from the bridge, through quiet streets', minus: 'Only two avenues lead there' },
    { id: 'khar', name: 'Khar boat works', s: 17420, end: 1, text: 'A boat builder at the far end, behind the broken bridge.', plus: 'No police car can make the jump', minus: 'A 120 km/h jump, or the long way through Bandra' }],
  train: [{ id: 'sisikon', name: 'Barn in Sisikon', s: 9434, x: 9.4, y: .12, text: 'A hay barn, 250 metres from the police station.', plus: 'Right beside the track', minus: 'The nearest officers can almost hear you' },
    { id: 'brunnen', name: 'Boathouse in Brunnen', s: 15250, x: 9.4, y: .12, text: 'A winter store for rowing boats behind the village.', plus: 'You skip the avalanche slope', minus: 'Every car from Brunnen will be looking for you' },
    { id: 'smithy', name: 'Old smithy in Flüelen', s: 1900, x: 56.3, y: .12, street: 1, text: 'A blacksmith’s shop on the Dorfstrasse, two streets behind the lake.', plus: 'Nobody expects you to turn back', minus: 'Far away once the train is moving' },
    { id: 'mill', name: 'Brunnen saw mill', s: 14590, x: 56.3, y: .12, street: 1, text: 'A saw mill on the Bahnhofstrasse in Brunnen.', plus: 'You can come down from the old mountain road', minus: 'One street from the police station' },
    { id: 'lift', name: 'Old ski lift', s: 17840, end: 1, text: 'A closed timber hall at the end of the valley road.', plus: 'The avalanche can bury the road behind you', minus: 'The longest way, and the slope is loose' }],
  ship: [{ id: 'capdail', name: 'Garage in Cap d’Ail', s: 7000, x: 9.6, y: .12, text: 'A private garage above the sea, one tunnel out of Monaco.', plus: 'Two minutes from the harbour', minus: 'Rane expects you to stay close' },
    { id: 'beaulieu', name: 'Villa in Beaulieu', s: 14260, x: 9.6, y: .12, text: 'An empty holiday villa with a double garage.', plus: 'Quiet street, high walls', minus: 'Ten kilometres of cliff road' },
    { id: 'eze', name: 'Olive press in Èze', s: 9288, x: 54.1, y: .12, street: 1, text: 'An old press house in the Rue des Oliviers.', plus: 'The Moyenne Corniche passes right above it', minus: 'A small town with few places to hide' },
    { id: 'cellar', name: 'Beaulieu wine cellar', s: 13060, x: 54.1, y: .12, street: 1, text: 'A wine merchant’s store on the Boulevard Marinoni.', plus: 'Shops, lanes and a car park close by', minus: 'You cross the whole cliff road first' },
    { id: 'villefranche', name: 'Fishing boathouse', s: 17190, end: 1, text: 'Pierre’s boathouse on the old quay of Villefranche.', plus: 'Pierre drops his nets across the road behind you', minus: 'The whole Basse Corniche, with a helicopter above' }],
};
export const TRUCK = { back: -4.6, front: 3.9, floor: 1.2, roof: 4.02, nose: 6.6, vaultZ: 3.4 };
export const GAP = { a: 16200, b: 16232 }, RAMP = 20, RAMP_H = 2.3;
export const START = 330, WORLI = 9200, ESCAPE = 10350, SAFE = 17420;
export const ANIMS = ['idle-a', 'walk', 'jog', 'sprint', 'walk-backwards', 'jump-air', 'jump-land', 'fighting-idle', 'fighting-left-jab', 'fighting-right-jab', 'punch-cross', 'kick-front', 'kick-roundhouse', 'defend', 'hit-head', 'hit-chest', 'hit-knockback', 'death-a', 'death-b', 'death-c', 'laytoidle', 'driving', 'interact', 'help-two-arms', 'pistol-idle-aim', 'pistol-walk', 'pistol-shoot', 'pistol-reload', 'roll', 'tumbling', 'freefall', 'land-three-point', 'idle-hurt', 'crawl', 'open-door', 'pickup-table', 'victory', 'idle-foldarms', 'swim-idle', 'run-anime', 'strafe-left', 'strafe-right', 'crouch-idle', 'crouch-walk', 'climb-ladder', 'idle-subtle', 'victory-fist-pump', 'walk-carry', 'fixing-kneeling'];
