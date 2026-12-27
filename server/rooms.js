// Lobby and room logic, kept free of sockets so it can be tested on its own.
export const CHARACTERS = ['kabir', 'arjun', 'dev', 'vikram', 'sameer', 'zoya', 'meera', 'tara'];
export const MISSIONS = ['truck', 'train', 'ship'];
export const TRICKS = ['hack', 'roof', 'guns', 'ram', 'jump', 'guest', 'staff', 'climb', 'auction']; // ways in that the police can learn about
export const RIDES = { coupe: 2, bike: 2, hatch: 4, suv: 4, van: 4, pickup: 4, cargo: 2, rickshaw: 3 }, BOATS = ['speedboat', 'jetski'], PAINTS = 8; // vehicles in the garage and how many they carry
export const HOUSES = { truck: ['haji', 'worli', 'khetwadi', 'tardeo', 'mahim', 'khar'], train: ['sisikon', 'brunnen', 'lift'], ship: ['capdail', 'beaulieu', 'villefranche'] };
export const MAX_PLAYERS = 5;
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', ALL_HOUSES = Object.values(HOUSES).flat();
const clean = (t, n) => (typeof t === 'string' ? t : '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
const cleanName = n => clean(n, 16) || 'Player';

export class Rooms {
  constructor(random = Math.random) { this.rooms = new Map(); this.random = random; this.nextId = 1; }
  newCode() { for (;;) { let c = ''; for (let i = 0; i < 5; i++) c += ABC[Math.floor(this.random() * ABC.length)]; if (!this.rooms.has(c)) return c; } }
  add(room, name) { const taken = new Set([...room.players.values()].map(p => p.char)), n = room.players.size; const p = { id: 'p' + this.nextId++, name: cleanName(name), char: CHARACTERS.find(c => !taken.has(c)), ready: false, ride: ['coupe', 'bike', 'pickup', 'suv', 'hatch'][n] ?? 'coupe', paint: n, boat: n % 2 ? 'jetski' : 'speedboat', with: null, vote: null }; room.players.set(p.id, p); return p; }
  create(name) { const room = { code: this.newCode(), players: new Map(), host: null, started: false, mission: MISSIONS[0], police: { level: 1, learned: [], done: [], houses: [] }, chat: [], plan: [], planId: 1 }; const p = this.add(room, name); room.host = p.id; this.rooms.set(room.code, room); return { room, player: p }; }
  join(code, name) {
    const room = this.rooms.get(String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
    if (!room) return { error: 'No lobby has that code. Check it with the host.' };
    if (room.started) return { error: 'That mission has already started.' };
    if (room.players.size >= MAX_PLAYERS) return { error: 'That lobby is full. Five players is the limit.' };
    return { room, player: this.add(room, name) };
  }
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
  vote(room, pid, house) { const p = room.players.get(pid); if (!p || room.started || !HOUSES[room.mission].includes(house)) return false; p.vote = house; return true; }
  safe(room) { const n = {}; for (const p of room.players.values()) if (p.vote) n[p.vote] = (n[p.vote] || 0) + 1; const top = Math.max(0, ...Object.values(n)), l = HOUSES[room.mission].filter(h => n[h] === top && top); if (!l.length) return null; const h = room.players.get(room.host)?.vote; return l.includes(h) ? h : l[0]; }
  // The host chooses the mission and brings their saved progress: how strong the police are and what they have learned.
  setup(room, pid, d) {
    if (pid !== room.host || room.started || !d || typeof d !== 'object') return false; const list = (a, ok) => Array.isArray(a) ? ok.filter(k => a.includes(k)) : [];
    if (d.mission !== undefined) { if (!MISSIONS.includes(d.mission)) return false; if (d.mission !== room.mission) { room.mission = d.mission; room.plan = []; for (const p of room.players.values()) { p.ready = false; p.vote = null; } } }
    if (d.police) room.police = { level: Math.min(7, Math.max(1, Math.round(Number(d.police.level)) || 1)), learned: list(d.police.learned, TRICKS), done: list(d.police.done, MISSIONS), houses: list(d.police.houses, ALL_HOUSES) }; return true;
  }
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
  start(room, pid) { if (pid !== room.host || !this.canStart(room)) return false; room.started = true; return true; }
  reopen(room, pid) { if (pid !== room.host) return false; room.started = false; for (const p of room.players.values()) p.ready = false; return true; }
  leave(room, pid) { // returns the new host id when the host changed
    room.players.delete(pid); if (!room.players.size) { this.rooms.delete(room.code); return null; } this.settle(room);
    if (room.host === pid) { room.host = room.players.keys().next().value; return room.host; } return null;
  }
  view(room) { return { code: room.code, mission: room.mission, police: room.police, safe: this.safe(room), host: room.host, started: room.started, max: MAX_PLAYERS, canStart: this.canStart(room), players: [...room.players.values()].map(({ id, name, char, ready, ride, paint, boat, with: w, vote }) => ({ id, name, char, ready, ride, paint, boat, with: w, vote })) }; }
}
