// Thin WebSocket wrapper: lobby messages, frequent state, reliable events.
export class Net {
  constructor() { this.h = {}; this.id = null; this.room = null; this.up = false; }
  on(k, f) { this.h[k] = f; return this; } fire(k, ...a) { this.h[k]?.(...a); }
  connect() { if (this.ws?.readyState === 1) return Promise.resolve(); return new Promise((ok, no) => { const w = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`); w.onopen = () => { this.up = true; ok(); }; w.onerror = () => no(new Error('Cannot reach the game server.')); w.onclose = () => { const was = this.up; this.up = false; if (was) this.fire('closed'); }; w.binaryType = 'arraybuffer'; w.onmessage = ev => { if (typeof ev.data !== 'string') return this.fire('voice', ev.data); const m = JSON.parse(ev.data); if (m.t === 'you') { this.id = m.id; this.key = m.key; } else if (m.t === 'lobby' || m.t === 'start' || m.t === 'back' || m.t === 'came') this.room = m.room; else if (m.t === 'host' && this.room) this.room.host = m.id; this.fire(m.t, m); }; }); }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  sendBin(b) { if (this.ws?.readyState === 1 && this.ws.bufferedAmount < 65536) this.ws.send(b); }
  ev(k, d, to) { this.send({ t: 'e', k, d, to }); }
  get host() { return !!this.room && this.room.host === this.id; }
}
