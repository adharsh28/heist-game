# Zero Trace

A co-op heist game for one to five players, made with Three.js. It is 3 pm in Mumbai. An armoured truck is on Marine Drive with a steel case inside. Take the case, lose the police, and bring it to the safe house. How you do it is up to you.

## Play

You need [Node.js](https://nodejs.org) 18 or newer, and Chrome or Edge.

```
npm install
npm start
```

Open http://localhost:3000. To play alone, create a lobby and start.

### With friends

| Where they are | What to do |
| --- | --- |
| Same Wi-Fi | `npm start` prints an address such as `http://192.168.1.5:3000`. Friends open it. If Windows asks, allow Node.js on private networks. |
| Somewhere else | Put the server online. `render.yaml` is ready for render.com: New, Blueprint, choose this repository. Everyone then opens the address it gives you. |

One player creates a lobby and shares the room code or the invite link. Everyone picks a character and presses "I'm ready". The host starts the mission.

## Controls

| Key | Action |
| --- | --- |
| W A S D | Move or drive |
| Mouse | Look. Left button hits or shoots, right button aims or blocks |
| Shift | Run, or boost in a vehicle |
| Space | Jump, or handbrake |
| F | Get in, get out, jump out at speed |
| E | The action shown on screen |
| Q, R | Fists or pistol, reload |
| G | Drop the case so someone else can carry it |
| V, B, M | Camera, look back, sound |
| Esc | Pause menu, picture quality |

## Ways to do the job

- Stay within 24 m of the truck to hack its doors. Arjun is twice as fast.
- Jump onto the roof and force the lock, or throw the driver out and drive the truck yourself.
- Ram it or shoot it until it stops.
- Steal any car, including police cars.
- If a car is wrecked, get out or pull your friend out before it explodes, then share another vehicle.
- If you go down, a teammate can help you up. If everybody is down, the mission fails.
- The mission also fails if the truck reaches Worli before anyone gets in, or if it gets 900 m ahead of everyone.

## Folders

| Folder | What is in it |
| --- | --- |
| `public/assets/models/characters` | 8 playable characters, guard, police officer, caller (GLB) |
| `public/assets/models/vehicles` | Cars, bikes, truck, police cars, aircraft, steel case (GLB) |
| `public/assets/models/world` | Marine Drive and Sea Link sections (GLB). The game builds the full 17.8 km road from `assets/data/route.json` |
| `public/assets/models/animations` | 71 motion clips shared by all characters (GLB) |
| `public/js` | The game |
| `server` | Lobby and message server, with tests (`npm test`) |
| `blender` | `heist-game.blend`: 1 Characters, 2 Vehicles, 3 World |
| `tools` | Scripts that made the models |

`public/js/game.js` is what each player's browser runs. `public/js/host.js` runs only for the host and controls the truck, guards, police and rules. `public/js/config.js` has the characters, vehicles and their numbers, so start there to change the balance.

See [CREDITS.md](CREDITS.md) for sources and licences.
