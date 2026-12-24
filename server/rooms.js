// Lobby and room logic, kept free of sockets so it can be tested on its own.
export const CHARACTERS = ['kabir', 'arjun', 'dev', 'vikram', 'sameer', 'zoya', 'meera', 'tara'];
export const MAX_PLAYERS = 5;
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const cleanName = n => (typeof n === 'string' ? n : '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16) || 'Player';

export class Rooms {
  constructor(random = Math.random) { this.rooms = new Map(); this.random = random; this.nextId = 1; }
  newCode() { for (;;) { let c = ''; for (let i = 0; i < 5; i++) c += ABC[Math.floor(this.random() * ABC.length)]; if (!this.rooms.has(c)) return c; } }
  add(room, name) { const taken = new Set([...room.players.values()].map(p => p.char)); const p = { id: 'p' + this.nextId++, name: cleanName(name), char: CHARACTERS.find(c => !taken.has(c)), ready: false }; room.players.set(p.id, p); return p; }
  create(name) { const room = { code: this.newCode(), players: new Map(), host: null, started: false }; const p = this.add(room, name); room.host = p.id; this.rooms.set(room.code, room); return { room, player: p }; }
  join(code, name) {
    const room = this.rooms.get(String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
    if (!room) return { error: 'No lobby has that code. Check it with the host.' };
    if (room.started) return { error: 'That mission has already started.' };
    if (room.players.size >= MAX_PLAYERS) return { error: 'That lobby is full. Five players is the limit.' };
    return { room, player: this.add(room, name) };
  }
  pick(room, pid, char) { const p = room.players.get(pid); if (!p || room.started || !CHARACTERS.includes(char)) return false; for (const q of room.players.values()) if (q.char === char && q !== p) return false; p.char = char; return true; }
  ready(room, pid, v) { const p = room.players.get(pid); if (p && !room.started) p.ready = !!v; }
  canStart(room) { return !room.started && [...room.players.values()].every(p => p.ready || p.id === room.host); }
  start(room, pid) { if (pid !== room.host || !this.canStart(room)) return false; room.started = true; return true; }
  reopen(room, pid) { if (pid !== room.host) return false; room.started = false; for (const p of room.players.values()) p.ready = false; return true; }
  leave(room, pid) { // returns the new host id when the host changed
    room.players.delete(pid); if (!room.players.size) { this.rooms.delete(room.code); return null; }
    if (room.host === pid) { room.host = room.players.keys().next().value; return room.host; } return null;
  }
  view(room) { return { code: room.code, host: room.host, started: room.started, max: MAX_PLAYERS, canStart: this.canStart(room), players: [...room.players.values()].map(({ id, name, char, ready }) => ({ id, name, char, ready })) }; }
}
