# Zero Trace

A co-op heist game for two to five players, made with Three.js. Five missions are ready, and the host picks one in the lobby:

| Mission | Where | The job |
| --- | --- | --- |
| The red stone | Mumbai, 3 pm | An armoured truck on Marine Drive carries the stone in a steel case. Get it out and bring it to your safe house. |
| The blue stone | Swiss Alps, 10:40 pm | The last train along Lake Uri carries the stone in a guarded coach. Take it before Brunnen, then race down the lake road. |
| The green stone | Monaco, 5:10 am | A cruise ship sells the stone on its way into the harbour. Get aboard from your boats, take it from the strongroom or win it at the auction, then race up the coast road. |
| The yellow stone | London, 8:20 pm | An auction house beside the Thames sells the stone as the last of nine lots, on a rainy evening. Swap it, buy it, take it in the dark, or rob the man who wins it. Leave by road or by boat. |
| The white stone | Dubai, 5:40 pm | A private freight plane takes the last stone out of the country at sunset. Get on board while it is loaded or catch it on the runway, open the armoured box, and come back down over the desert in a buggy, under a parachute, or with the whole plane. |

There are no rules about how you do it. The police are the problem: they arrest people, and after every job you win they get stronger.

## Play

You need [Node.js](https://nodejs.org) 18 or newer, and Chrome or Edge. Install once:

```
npm install
```

| Command | Where the game runs |
| --- | --- |
| `npm start` | On this computer and the same Wi-Fi |
| `npm run ngrok` | The same, plus a public link for friends anywhere |

Open http://localhost:3000. It is the same game and the same lobbies on every address, so you can play on localhost while friends use the ngrok link. It is a team game, but you can create a lobby and press "Practise alone" to learn a mission. If Windows asks, allow Node.js on private networks.

### ngrok setup, once

If the ngrok program already works on this computer, its token is found automatically. Otherwise:

1. Copy your token from https://dashboard.ngrok.com/get-started/your-authtoken
2. Copy `.env.example` to a new file called `.env` and paste the token after `NGROK_AUTHTOKEN=`. Git ignores `.env`, so the token stays on your computer.

On ngrok's free plan, friends first see a warning page and press "Visit Site". The first visit downloads about 7 to 10 MB per player on Low and 22 to 29 MB on the higher picture levels, which counts towards the plan's monthly data limit.

The link works only while the command is running. To keep the game online all the time, `render.yaml` is ready for render.com: New, Blueprint, choose this repository.

### The lobby

One player creates a lobby and shares the room code or the invite link. The lobby has four tabs:

1. **Mission.** The host picks it.
2. **Crew.** Everyone picks a character.
3. **Garage.** Everyone picks their own vehicle and its colour, or takes a seat beside a friend: sports car, motorbike, hatchback, SUV, van, pickup, cargo truck, auto-rickshaw. For Monaco and London there is also a speedboat or a jet ski.
4. **Plan.** The map of the whole city with its streets, buildings and places. Click any building to make it your safe place, or vote for one of the ready ones. Drag to move, use the wheel to zoom, and press "Whole city" to see everything at once. You can also draw routes and put pins on the map. The mission cannot start before a safe house is chosen.

Then everyone presses "I'm ready" and the host starts. After a win the host can go straight on to the next mission.

### Leaving and coming back

"Leave" is always at the top of the screen. If somebody leaves by mistake, closes the tab or loses the connection, the mission goes on and their place is kept. Open the game again and press "Go back to room", or type the room code with the same name. A broken connection repairs itself. If the host drops out, another player's computer takes over.

### Talking

Write with T, or hold C to talk. In the lobby you can also let the microphone open by itself whenever you speak. The first time, the browser asks for permission. Browsers allow a microphone only on `localhost` and on `https` addresses, so friends on the same Wi-Fi who want to talk should use the ngrok link too. Writing works everywhere.

### Picture settings

Press "Picture settings" at the top right at any time. Low, Medium, High and Realistic change everything at once, and single options such as shadows, wet road reflections and picture size can be changed one by one. **Automatic is the default.** It starts with a level that fits your graphics chip and then watches the speed while you play: the picture gets sharper, up to the resolution of your screen, as long as the game stays fast, and softer when it gets slow, so that steering and aiming stay quick. If there is plenty of room, it moves up a level the next time you are in the lobby. What it finds is remembered for every screen size. Whatever you choose yourself stays as you set it. Every player has their own settings, so friends on slower laptops can play in the same room. For a laptop without a graphics card, use Low. It has its own light models and simple surfaces. Every level also has its own picture size, enlarged to fill the screen: 540 lines on Low, 720 on Medium, 1080 on High, 1440 on Realistic. Text, buttons and maps grow with windows larger than 1920 × 1080.

Twelve switches decide how real the picture looks. You can flip each one while you drive and see the difference at once:

| Switch | What it adds |
| --- | --- |
| Procedural noise | Dirt, stains and patches, so that no wall or road repeats itself |
| Normal maps | Bumps and grain in stone, asphalt and cloth |
| Roughness | Wet, polished and dull places on the same surface |
| Ambient occlusion | Soft darkness where things touch |
| HDR sky | A painted sky that also lights the scene and shows in reflections |
| Soft shadows | Shadows from the sun, the moon and the city |
| Planar reflection | Puddles, wet streets and water that reflect what really stands there |
| Subsurface scattering | Light that shines through ears, fingers and leaves |
| Particles | Rain, spray, tyre smoke, steam, dust |
| Volumetric light | Beams and halos around lamps and headlights |
| Motion blur | The picture smears a little at high speed |
| Colour grade | Every place has its own colour grade |

On Low, normal maps, roughness, ambient occlusion, soft shadows, planar reflection and motion blur start switched off, because they cost the most.

## Controls

| Key | Action |
| --- | --- |
| W A S D | Move or drive |
| Mouse | Look. Left button hits or shoots, right button aims or blocks |
| Shift | Run, or boost in a vehicle |
| Space | Jump, handbrake, or lie flat on the train roof |
| F | Get in, get out, jump out at speed, climb out of a wreck. One press is enough. Hold it to break into a parked car |
| E | The action shown on screen |
| Q, R | Fists or pistol, reload |
| G | Drop the case so someone else can carry it |
| 1, 2, 3 | Choose when a list is open |
| Tab | Large map: click any building to hide there, drag to move, wheel to zoom |
| T, C | Write to the crew, hold to talk |
| V, B, M | Camera, look back, sound |
| Esc | Pause menu |

## Ways to do the job

**The truck**

- Stay within 24 m of it to hack its doors. Arjun is twice as fast.
- Jump onto the roof and force the lock, or throw the driver out and drive the truck yourself.
- Ram it or shoot it until it stops.
- The mission fails if the truck reaches Worli before anyone gets in, or if it gets 900 m ahead of everyone.

**The train**

- Walk in with the passengers before it leaves. Keep the pistol away and nobody will notice you.
- The door to the last coach is locked. Pick it, or knock out the guard who walks through the coaches and use his key.
- Go over the roof and open the hatch. Lie down for the low beam at every tunnel.
- Uncouple the last coach, turn a signal beside the track to red, pull the emergency brake, or throw the driver out.
- The mission fails if the train reaches Brunnen with the stone on board.

**The ship**

- Your boats start behind the ship. Match its speed. The stern platform leads to the crew door, the stairs on the right side are for guests, and a hook reaches every railing.
- Guards ignore guests on the main deck. A waiter's jacket from the changing room behind the kitchen opens the crew doors. Inspector Rane is on board, and she remembers faces.
- The strongroom is at the front of the lowest deck. Or take a paddle in the auction hall and bid: you need somebody at the computer behind the lobby desk to make the bank believe you.
- Guards report by radio. A while after you knock one out, somebody asks for him. Take his radio, or stand beside him, and give the right answer.
- Stop the engines or take the helm to win time. The mission fails if the ship docks before the stone is off.
- On the water, police boats join in and close the harbour mouth. If you fall in, hold E and a boat comes to you. Your cars wait on the quay.

**The auction house**

- Nine lots, 36 seconds each. The stone lies in the viewing room until lot 5, waits in the strongroom in the basement, and comes up again for lot 9.
- Guests walk in at the front, but bags are searched there and your pistol stays at the desk. At the back there are a staff door, a loading door and a scaffolding.
- Swap: the glass case has an alarm. Turn it off in the camera room, keep the guards busy with a broken tray, and change the stone for the copy. Nobody notices until lot 9.
- Buy: take a paddle in the saleroom. Somebody has to write a better letter from the bank upstairs. Without the telephone exchange in the basement, fewer people bid against you.
- Dark: pull the main switch in the basement and take the stone. The generator starts after half a minute, or later if you drain it first.
- Rob: let Magnus Vale win and stop his black limousine on the river road before it reaches his helicopter.
- Two of the bidders are police officers, and Inspector Rane is there as well.
- Cameras in the streets tell the police where the stone is. Shoot them, or blind them all from the camera room.
- Boats lie below the river wall, right across the road. On the river, look out for police boats and for officers on the bridges. The ladder in the wall is everywhere.

**The freight plane**

- The ramp closes two and a half minutes after you arrive. Then the plane rolls to the runway, takes off and flies over the city. About three minutes after take-off it is out of reach.
- Ground crew: orange vests hang in the locker room at the near end of the freight terminal. In a vest you can walk up the ramp, as long as you carry no gun. The guard beside the box must not see you crack it.
- Freight: two open containers stand on trolleys beside the terminal. Hide in one and you are loaded. Climb out when the ramp is closed.
- Late: drive up behind the tail while the plane rolls and jump onto the hatch, or beside the crew door on its right.
- Cockpit: break or hack the door behind the box and throw the captain out. W and S control the speed on the ground and the height in the air. The straight road through the desert is long enough to land on.
- Somebody in the control room, at the far end of the terminal, can hold the flight back once and lock the airport gate open.
- In an alarm the airport gate closes in seconds. Open it from the gatehouse, or hit it at more than 70 km/h.
- In the hold stand two dune buggies and a rack of parachutes. Open the ramp first. The buggy at the back has to leave first. A and D steer on the way down.
- When you touch the ground the police come from all sides, with a helicopter. Cars lose speed in deep sand, buggies do not.

**All missions**

- Turn off the main road. The streets, junctions and houses are the real ones from the map: London from Tower Hill to Chelsea, Mumbai from Churchgate to Worli, Beaulieu and Villefranche on the Riviera, Flüelen and Brunnen in the Alps, and in Dubai Garhoud, Sheikh Zayed Road, the boulevard around the tower and the desert road at Al Qudra. Only the last part of Mumbai, around the broken bridge, is made up.
- The police only know where they saw you last. Turn a corner, put a building between you, or wait below one of the houses on pillars, where you can drive in under the roof.
- The small map shows the streets, your friends, the police and the way to the safe house. Get out of sight before you drive in. If the police watch you go in, that house is lost, but its door stays open: leave on foot or by car and choose another one on the large map.
- Take any car, motorbike or scooter. Hold F beside a parked one to break in; some have an alarm. Press F beside a slow or waiting car to throw the driver out. Police cars, taxis and buses work too.
- The city goes on without you. Cars keep their lane, queue and stop at red lights, people walk along the pavements, wait for green, cross, chat, and run when there is shooting or a car comes too close.
- If a car is wrecked, press F to get out, or pull your friend out before it explodes, then share another vehicle.
- If you go down, a teammate can help you up.

## The police

- An officer who reaches someone on the ground needs four seconds to put the handcuffs on. Stop him, or your friend goes to the nearest police station.
- Until the car gets there you can block it, wreck it or steal it. In the car, press E to kick the seat and slow the driver down.
- In a cell you can pick the lock, call the crew, pretend to be ill, or lie to Inspector Rane. A good lie sends half of the officers away. A bad one gives away the safe house.
- The crew can go in by the front or the back door, cut the power behind the building, or drive through the wall of the cells from the car park.
- After five minutes the prison van leaves. If it gets away, or if the whole crew is caught, the game is over.
- A stone that was on the prisoner is locked in the evidence room of the same station.
- Every win raises the police level, up to 7: better aim, more cars, body armour from level 3, spike strips from level 4 and a helicopter at night, and in Mumbai from level 5. They also learn the tricks you used, and those take longer next time. The host's browser remembers the level.

## Folders

| Folder | What is in it |
| --- | --- |
| `public/assets/models/characters` | 8 playable characters, Inspector Rane, officers, guards, conductor, captain, eleven passers-by and guests (GLB) |
| `public/assets/models/vehicles` | Cars, bikes, trucks, boats, train, cruise ship, police cars and boats, helicopter, aircraft, steel case (GLB) |
| `public/assets/models/light` | Light copies of all people and vehicles for the Low picture level, made by `tools/make_light_models.mjs` |
| `public/assets/models/kerb` | One-piece copies of the vehicles, for the hundreds that stand at the kerb, made by `tools/make_kerb_models.mjs` |
| `public/assets/data` | The roads, and `city_*.json`: streets, houses, parks, crossings and traffic lights of each city, made from OpenStreetMap by `tools/cities/build_city.py`. `dubai_extra.json` belongs to the 3D city of Dubai |
| `public/assets/models/world` | Sections of Marine Drive, the Sea Link, the Axenstrasse and Port Hercule, the auction house, and the whole city of Dubai (GLB). The game builds the full roads of 17.8, 18.5, 17.2, 11.8 and 21 km from `assets/data` |
| `public/assets/models/animations` | 71 motion clips shared by all characters (GLB) |
| `public/js` | The game. `missions` has one file per mission |
| `server` | Lobby and message server, with tests (`npm test`) |
| `blender` | `heist-game.blend`: 1 Characters, 2 Vehicles, 3 World - Mumbai, 4 World - Swiss Alps, 5 World - Monaco, 6 The ship Solenne, 7 The auction house. `month5-dubai.blend`: 1 Dubai, 2 Aircraft and vehicles |
| `tools` | Scripts that made the models and the cities |

`public/js/game.js` is what each player's browser runs. `public/js/host.js` runs only for the host and controls traffic, guards, police and rules; `law.js` adds arrests and breakouts. `public/js/missions/truck.js`, `train.js`, `ship.js`, `auction.js` and `flight.js` hold what is special about each mission, and `mumbai.js`, `alps.js`, `monaco.js`, `london.js` and `dubai.js` build the five places. `plane.js` is the freight plane: its rooms, its way over the airfield and its flight. `model3d.js` draws a city that was built in Blender. `hall-plan.js` is the floor plan of the auction house, and `hall.js` builds the rooms from it. `streets.js` plans the streets and blocks beside the main road and finds the way through them, and `city.js` draws them. `map.js` draws the maps, and `homes.js` turns a plot picked on the map into a safe house. `public/js/config.js` has the characters, vehicles, safe houses and their numbers, so start there to change the balance.

The cities are in `realcity.js` (streets, routes, what one bumps into), `realdraw.js` (how it looks), `traffic.js` (which cars there are, and the lights), `parked.js` (taking parked cars) and `people.js` (the people). `tools/vehicles/build_cars.py` makes the cars, buses and the scooter with Blender's Python module.

### How Dubai was made

1. `tools/routes/dubai.py` lays the main road over the real streets.
2. `tools/cities/fetch_osm.py` runs inside Blender and downloads the map around that road from OpenStreetMap: streets, buildings with their heights, parks, water, runways.
3. `tools/cities/dubai_map.py` straightens the map along the road and writes it as an `.osm` file.
4. `tools/cities/blosm_city.py` gives that file to the Blender add-on [Blosm](https://github.com/vvoovv/blosm), which builds houses with walls and roofs and the streets from it, then sorts everything into pieces of 120 metres and adds facades.
5. `tools/optimize_city.mjs dubai` packs it into `dubai_city.glb` (5 MB).
6. `tools/vehicles/build_month5.py` models the plane, the buggy, the tug and the freight terminal in Blender.

New cities can use the same six steps.

See [CREDITS.md](CREDITS.md) for sources and licences.
