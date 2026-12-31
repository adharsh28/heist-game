// Lobby and room logic, kept free of sockets so it can be tested on its own.
export const CHARACTERS = ['kabir', 'arjun', 'dev', 'vikram', 'sameer', 'zoya', 'meera', 'tara'];
export const MISSIONS = ['truck', 'train', 'ship', 'auction', 'flight'];
export const TRICKS = ['hack', 'roof', 'guns', 'ram', 'jump', 'guest', 'staff', 'climb', 'auction', 'swap', 'power', 'cargo', 'air']; // ways in that the police can learn about
export const RIDES = { coupe: 2, bike: 2, hatch: 4, suv: 4, van: 4, pickup: 4, cargo: 2, rickshaw: 3 }, BOATS = ['speedboat', 'jetski'], PAINTS = 8; // vehicles in the garage and how many they carry
export const HOUSES = { truck: ['haji', 'worli', 'khetwadi', 'tardeo', 'mahim', 'khar'], train: ['sisikon', 'brunnen', 'smithy', 'mill', 'lift'], ship: ['capdail', 'beaulieu', 'eze', 'cellar', 'villefranche'], auction: ['savoy', 'pimlico', 'tachbrook', 'cheyne'], flight: ['creek', 'satwa', 'marsa', 'camp', 'qudra'] };
export const MAX_PLAYERS = 5;
const OWN = /^own-\d{1,5}-\d$/; // a plot in the streets that somebody picked on the map
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', ALL_HOUSES = Object.values(HOUSES).flat();
const clean = (t, n) => (typeof t === 'string' ? t : '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
const cleanName = n => clean(n, 16) || 'Player';

export class Rooms {
  constructor(random = Math.random, now = Date.now) { this.rooms = new Map(); this.random = random; this.now = now; this.nextId = 1; }
  newKey() { let k = ''; for (let i = 0; i < 24; i++) k += ABC[Math.floor(this.random() * ABC.length)]; return k; } // proves later that a seat belongs to somebody
  newCode() { for (;;) { let c = ''; for (let i = 0; i < 5; i++) c += ABC[Math.floor(this.random() * ABC.length)]; if (!this.rooms.has(c)) return c; } }
  add(room, name) { const taken = new Set([...room.players.values()].map(p => p.char)), n = room.players.size; const p = { id: 'p' + this.nextId++, key: this.newKey(), name: cleanName(name), char: CHARACTERS.find(c => !taken.has(c)), ready: false, ride: ['coupe', 'bike', 'pickup', 'suv', 'hatch'][n] ?? 'coupe', paint: n, boat: n % 2 ? 'jetski' : 'speedboat', with: null, vote: null }; room.players.set(p.id, p); return p; }
  create(name) { const room = { code: this.newCode(), players: new Map(), away: new Map(), cp: '', auto: null, host: null, started: false, mission: MISSIONS[0], police: { level: 1, learned: [], done: [], houses: [] }, chat: [], plan: [], planId: 1 }; const p = this.add(room, name); room.host = p.id; this.rooms.set(room.code, room); return { room, player: p }; }
  // key: what the player got the first time. It gives back the same seat after a lost connection, also in the middle of a mission.
  join(code, name, key) {
    const room = this.rooms.get(String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
    if (!room) return { error: 'No lobby has that code. Check it with the host.', gone: true };
    const same = typeof key === 'string' && key ? [...room.players.values()].find(p => p.key === key) : null; if (same) return { room, player: same, back: room.started, taken: true }; // the old connection is dead, but nobody noticed yet
    if (room.started) { const n = cleanName(name).toLowerCase(), l = [...room.away.values()], a = l.find(p => p.key === key) ?? l.find(p => p.name.toLowerCase() === n); if (a && room.players.size < MAX_PLAYERS) { room.away.delete(a.id); if ([...room.players.values()].some(p => p.char === a.char)) a.char = this.freeChar(room); room.players.set(a.id, a); if (!room.players.has(room.host)) room.host = a.id; this.settle(room); return { room, player: a, back: true }; } }
    if (room.players.size >= MAX_PLAYERS) return { error: 'That lobby is full. Five players is the limit.' };
    const player = this.add(room, name); if (!room.players.has(room.host)) room.host = player.id; return { room, player, back: room.started };
  }
  freeChar(room) { const t = new Set([...room.players.values()].map(p => p.char)); return CHARACTERS.find(c => !t.has(c)); }
  pick(room, pid, char) { const p = room.players.get(pid); if (!p || room.started || !CHARACTERS.includes(char)) return false; for (const q of room.players.values()) if (q.char === char && q !== p) return false; p.char = char; return true; }
  // The garage: every player takes a vehicle and a colour, or rides with a friend who has a seat left.
  ride(room, pid, d) {
    const p = room.players.get(pid); if (!p || room.started || !d || typeof d !== 'object') return false;
    if (d.with !== undefined) { if (d.with === null) p.with = null; else { const q = room.players.get(d.with); if (!q || q === p || q.with || this.riders(room, q).filter(r => r !== p).length >= RIDES[q.ride] - 1) return false; p.with = q.id; for (const r of this.riders(room, p)) r.with = null; } }
    if (d.ride !== undefined) { if (!Object.hasOwn(RIDES, d.ride)) return false; p.ride = d.ride; p.with = null; } if (d.boat !== undefined) { if (!BOATS.includes(d.boat)) return false; p.boat = d.boat; }
    if (d.paint !== undefined) { if (!Number.isInteger(d.paint) || d.paint < 0 || d.paint >= PAINTS) return false; p.paint = d.paint; } this.settle(room); return true;
  }
  riders(room, p) { return [...room.players.values()].filter(q => q.with === p.id); }
  settle(room) { for (const p of room.players.values()) { if (!p.with) continue; const q = room.players.get(p.with); if (!q || q.with || this.riders(room, q).indexOf(p) >= RIDES[q.ride] - 1) p.with = null; } }
  // Everybody votes for a safe house. The most votes win; the host decides a tie.
  vote(room, pid, house) { const p = room.players.get(pid); if (!p || room.started || !HOUSES[room.mission].includes(house) && !(typeof house === 'string' && OWN.test(house))) return false; p.vote = house; return true; }
  safe(room) { const n = {}; for (const p of room.players.values()) if (p.vote) n[p.vote] = (n[p.vote] || 0) + 1; const top = Math.max(0, ...Object.values(n)), l = [...HOUSES[room.mission], ...Object.keys(n).filter(h => OWN.test(h))].filter(h => n[h] === top && top); if (!l.length) return room.auto; const h = room.players.get(room.host)?.vote; return l.includes(h) ? h : l[0]; }
  // The host chooses the mission and brings their saved progress: how strong the police are and what they have learned.
  setup(room, pid, d) {
    if (pid !== room.host || room.started || !d || typeof d !== 'object') return false;
    if (d.mission !== undefined) { if (!MISSIONS.includes(d.mission)) return false; if (d.mission !== room.mission) this.turn(room, d.mission); }
    if (d.police) this.police(room, d.police); return true;
  }
  turn(room, mission) { room.mission = mission; room.plan = []; room.auto = null; for (const p of room.players.values()) { p.ready = false; p.vote = null; } }
  police(room, q) { const list = (a, ok) => Array.isArray(a) ? ok.filter(k => a.includes(k)) : []; room.police = { level: Math.min(7, Math.max(1, Math.round(Number(q.level)) || 1)), learned: list(q.learned, TRICKS), done: list(q.done, MISSIONS), houses: list(q.houses, ALL_HOUSES) }; }
  // Straight on to the next mission, with the same crew. Without a vote the crew heads for a house the police do not watch yet; they can change it on the way.
  next(room, pid, d) { if (pid !== room.host || !room.started) return false; const i = MISSIONS.indexOf(room.mission); this.turn(room, MISSIONS[(i + 1) % MISSIONS.length]); if (d?.police && typeof d.police === 'object') this.police(room, d.police); const l = HOUSES[room.mission]; room.auto = l.find(h => !room.police.houses.includes(h)) ?? l.at(-1); room.cp = ''; room.away.clear(); return true; }
  // Talking: the last lines are kept, so that someone who joins later can read them.
  say(room, pid, text) { const p = room.players.get(pid), t = clean(text, 200); if (!p || !t) return null; const m = { from: pid, name: p.name, text: t }; room.chat.push(m); if (room.chat.length > 40) room.chat.shift(); return m; }
  // The planning map: lines and pins in map metres. Returns what the others need to know, or null.
  draw(room, pid, d) {
    const p = room.players.get(pid); if (!p || !d || typeof d !== 'object') return null; const mine = room.plan.filter(q => q.by === pid);
    if (d.op === 'undo') { const q = mine.at(-1); if (!q) return null; room.plan = room.plan.filter(o => o !== q); return { op: 'del', id: q.id }; }
    if (d.op === 'clear') { room.plan = pid === room.host ? [] : room.plan.filter(q => q.by !== pid); return { op: 'all', plan: room.plan }; }
    if (d.op !== 'add' || mine.length >= 60) return null; const pt = a => Array.isArray(a) && a.length === 2 && a.every(v => Number.isFinite(v) && Math.abs(v) < 1e5) ? a.map(Math.round) : null;
    const pts = Array.isArray(d.p) ? d.p.slice(0, 120).map(pt).filter(Boolean) : []; if (d.kind === 'line' ? pts.length < 2 : d.kind !== 'pin' || pts.length < 1) return null;
    const q = { id: room.planId++, by: pid, c: [...room.players.keys()].indexOf(pid), kind: d.kind, p: d.kind === 'pin' ? pts.slice(0, 1) : pts, ...(d.kind === 'pin' ? { t: clean(d.label, 28) } : {}) }; room.plan.push(q); return { op: 'add', item: q };
  }
  ready(room, pid, v) { const p = room.players.get(pid); if (p && !room.started) p.ready = !!v; }
  canStart(room) { return !room.started && !!this.safe(room) && [...room.players.values()].every(p => p.ready || p.id === room.host); }
  start(room, pid) { if (pid !== room.host || !this.canStart(room)) return false; room.started = true; room.cp = ''; room.away.clear(); return true; }
  reopen(room, pid) { if (pid !== room.host) return false; room.started = false; room.auto = null; room.away.clear(); for (const p of room.players.values()) p.ready = false; return true; }
  leave(room, pid) { // returns the new host id when the host changed
    const p = room.players.get(pid); room.players.delete(pid); if (room.started && p) room.away.set(pid, p); // the seat stays free for them until the mission is over
    if (!room.players.size) { if (room.started) room.empty = this.now(); else this.rooms.delete(room.code); return null; } this.settle(room);
    if (room.host === pid) { room.host = room.players.keys().next().value; return room.host; } return null;
  }
  // a mission everybody has left is kept for ten minutes, in case the whole crew lost its connection
  prune(keep = 600000) { for (const r of [...this.rooms.values()]) if (!r.players.size && this.now() - (r.empty ?? 0) > keep) this.rooms.delete(r.code); }
  view(room) { return { code: room.code, mission: room.mission, police: room.police, safe: this.safe(room), host: room.host, started: room.started, max: MAX_PLAYERS, canStart: this.canStart(room), players: [...room.players.values()].map(({ id, name, char, ready, ride, paint, boat, with: w, vote }) => ({ id, name, char, ready, ride, paint, boat, with: w, vote })) }; }
}
