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
  red: car('red_coupe', { w: 1.05, l: 2.3, h: 1.15, r: .38, vmax: 56, acc: 12.5, hp: 130, seats: [[-.4, .2, -.12], [.4, .2, -.12]], open: 1, label: 'red coupe' }),
  graphite: car('graphite_coupe', { w: 1.05, l: 2.3, h: 1.15, r: .38, vmax: 57, acc: 12.5, hp: 130, seats: [[-.4, .2, -.12], [.4, .2, -.12]], open: 1, label: 'graphite coupe' }),
  bluebike: { glb: 'blue_bike', bike: 1, w: .42, l: 1.05, h: 1.4, r: .32, vmax: 60, acc: 15, hp: 60, seats: [[0, .9, -.27], [0, 1.0, -.62]], open: 1, label: 'blue superbike' },
  yellowbike: { glb: 'yellow_bike', bike: 1, w: .42, l: 1.05, h: 1.4, r: .32, vmax: 60, acc: 15, hp: 60, seats: [[0, .9, -.27], [0, 1.0, -.62]], open: 1, label: 'yellow superbike' },
  hatch: car('hatchback', { w: .87, l: 1.92, h: 1.55, r: .32, vmax: 41, label: 'hatchback' }), van: car('van', { l: 2.33, h: 2.08, r: .35, vmax: 39, acc: 7, hp: 130, seats: [[-.42, .75, .75], [.42, .75, .75], [-.4, .75, -.3], [.4, .75, -.3]], label: 'van' }),
  escort: car('escort_suv', { w: .99, l: 2.35, h: 1.85, r: .4, vmax: 54, acc: 11, hp: 120, seats: [[-.42, .72, .25], [.42, .72, .25], [-.42, .72, -.75], [.42, .72, -.75]], label: 'escort SUV' }),
  policesuv: car('police_suv', { w: .99, l: 2.35, h: 1.85, r: .4, vmax: 55, acc: 11.5, hp: 110, police: 1, seats: [[-.42, .72, .25], [.42, .72, .25], [-.42, .72, -.75], [.42, .72, -.75]], label: 'police SUV' }),
  policecar: car('police_sedan', { vmax: 57, acc: 12, hp: 95, police: 1, label: 'police car' }),
  prisonvan: car('van', { l: 2.33, h: 2.08, r: .35, vmax: 40, acc: 7, hp: 170, police: 1, seats: [[-.42, .75, .75], [.42, .75, .75], [-.4, .75, -.3], [.4, .75, -.3]], label: 'prison van' }),
  truck: { glb: 'armoured_truck', w: 1.3, l: 5.6, h: 4, r: .52, vmax: 34, acc: 4.2, hp: 900, truck: 1, seats: [[-.55, 1.62, 5.1], [.55, 1.62, 5.1]], label: 'truck' },
  train: { glb: 'train_engine', w: 1.46, l: 47, h: 4, r: .46, vmax: 30, acc: 1, hp: 9999, truck: 1, train: 1, seats: [[-.5, 2.1, 7.2], [.5, 2.1, 7.2]], label: 'train' },
};
export const TRUCK = { back: -4.6, front: 3.9, floor: 1.2, roof: 4.02, nose: 6.6, vaultZ: 3.4 };
export const GAP = { a: 16200, b: 16232 }, RAMP = 20, RAMP_H = 2.3;
export const START = 330, WORLI = 9200, ESCAPE = 10350, SAFE = 17420;
export const ANIMS = ['idle-a', 'walk', 'jog', 'sprint', 'walk-backwards', 'jump-air', 'jump-land', 'fighting-idle', 'fighting-left-jab', 'fighting-right-jab', 'punch-cross', 'kick-front', 'kick-roundhouse', 'defend', 'hit-head', 'hit-chest', 'hit-knockback', 'death-a', 'death-b', 'death-c', 'laytoidle', 'driving', 'interact', 'help-two-arms', 'pistol-idle-aim', 'pistol-walk', 'pistol-shoot', 'pistol-reload', 'roll', 'tumbling', 'freefall', 'land-three-point', 'idle-hurt', 'crawl', 'open-door', 'pickup-table', 'victory', 'idle-foldarms', 'swim-idle', 'run-anime', 'strafe-left', 'strafe-right', 'crouch-idle', 'crouch-walk', 'climb-ladder', 'idle-subtle', 'victory-fist-pump', 'walk-carry', 'fixing-kneeling'];
