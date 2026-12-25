# Zero Trace

A co-op heist game for two to five players, made with Three.js. Two missions are ready, and the host picks one in the lobby:

| Mission | Where | The job |
| --- | --- | --- |
| The red stone | Mumbai, 3 pm | An armoured truck on Marine Drive carries the stone in a steel case. Get it out, cross the Sea Link and jump the unfinished bridge. |
| The blue stone | Swiss Alps, 10:40 pm | The last train along Lake Uri carries the stone in a guarded coach. Take it before Brunnen, then race down the lake road to a closed ski lift. |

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

On ngrok's free plan, friends first see a warning page and press "Visit Site". The first visit downloads about 21 MB per player, and the Swiss mission another 3 MB, which counts towards the plan's monthly data limit.

The link works only while the command is running. To keep the game online all the time, `render.yaml` is ready for render.com: New, Blueprint, choose this repository.

One player creates a lobby and shares the room code or the invite link. The host picks the mission. Everyone picks a character and presses "I'm ready". Then the host starts.

### Picture settings

Press "Picture settings" at the top right at any time. Low, Medium, High and Realistic change everything at once, and single options such as shadows, wet road reflections and picture size can be changed one by one. Automatic picks a level for your computer and lowers it if the game gets slow. Every player has their own settings, so friends on slower laptops can play in the same room. For a laptop without a graphics card, use Low or Medium.

## Controls

| Key | Action |
| --- | --- |
| W A S D | Move or drive |
| Mouse | Look. Left button hits or shoots, right button aims or blocks |
| Shift | Run, or boost in a vehicle |
| Space | Jump, handbrake, or lie flat on the train roof |
| F | Get in, get out, jump out at speed |
| E | The action shown on screen |
| Q, R | Fists or pistol, reload |
| G | Drop the case so someone else can carry it |
| 1, 2, 3 | Choose when a list is open |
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

**Both**

- Steal any car, including police cars.
- If a car is wrecked, get out or pull your friend out before it explodes, then share another vehicle.
- If you go down, a teammate can help you up.

## The police

- An officer who reaches someone on the ground needs four seconds to put the handcuffs on. Stop him, or your friend goes to the nearest police station.
- Until the car gets there you can block it, wreck it or steal it. In the car, press E to kick the seat and slow the driver down.
- In a cell you can pick the lock, call the crew, pretend to be ill, or lie to Inspector Rane. A good lie sends half of the officers away. A bad one gives away the safe house.
- The crew can go in by the front or the back door, cut the power behind the building, or drive through the wall of the cells from the car park.
- After five minutes the prison van leaves. If it gets away, or if the whole crew is caught, the game is over.
- A stone that was on the prisoner is locked in the evidence room of the same station.
- Every win raises the police level, up to 7: better aim, more cars, body armour from level 3, spike strips from level 4 and a helicopter in Mumbai from level 5. They also learn the tricks you used, and those take longer next time. The host's browser remembers the level.

## Folders

| Folder | What is in it |
| --- | --- |
| `public/assets/models/characters` | 8 playable characters, Inspector Rane, officers, guards, conductor, six passers-by (GLB) |
| `public/assets/models/vehicles` | Cars, bikes, truck, train, police cars, helicopter, aircraft, steel case (GLB) |
| `public/assets/models/world` | Marine Drive, Sea Link and Axenstrasse sections (GLB). The game builds the full 17.8 km and 18.5 km roads from `assets/data` |
| `public/assets/models/animations` | 71 motion clips shared by all characters (GLB) |
| `public/js` | The game. `missions` has one file per mission |
| `server` | Lobby and message server, with tests (`npm test`) |
| `blender` | `heist-game.blend`: 1 Characters, 2 Vehicles, 3 World - Mumbai, 4 World - Swiss Alps |
| `tools` | Scripts that made the models |

`public/js/game.js` is what each player's browser runs. `public/js/host.js` runs only for the host and controls traffic, guards, police and rules; `law.js` adds arrests and breakouts. `public/js/missions/truck.js` and `train.js` hold what is special about each mission, and `mumbai.js` and `alps.js` build the two places. `public/js/config.js` has the characters, vehicles and their numbers, so start there to change the balance.

See [CREDITS.md](CREDITS.md) for sources and licences.
