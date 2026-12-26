// Talking to the crew: written chat, and voice through the game's own server, so it works wherever the game does.
// Voice is packed with Opus where every browser in the room can read it (about 3 kB a second), otherwise with a simpler code.
import { CREWCOL } from './map.js';
import { clamp } from './core.js';
const $ = i => document.getElementById(i), RATE = 48000, FRAME = 2880, KEY = 'zt-voice'; // 60 ms pieces
const load = () => { try { return { how: 'hold', vol: 1, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { how: 'hold', vol: 1 }; } };
export const voice = load(); const save = () => { try { localStorage.setItem(KEY, JSON.stringify(voice)); } catch { } };
/* µ-law: eight bits for every sample at 16 kHz */
const enc = x => { const s = x < 0 ? 0x80 : 0; let v = Math.min(32635, Math.abs(x) * 32768 | 0) + 132, e = 7; for (let m = 0x4000; !(v & m) && e > 0; m >>= 1) e--; return ~(s | e << 4 | v >> e + 3 & 15) & 255; };
const DEC = Float32Array.from({ length: 256 }, (_, i) => { const u = ~i & 255, e = u >> 4 & 7, v = ((u & 15) << 3) + 132 << e; return (u & 0x80 ? 132 - v : v - 132) / 32768; });
const GRAB = 'class G extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(' + FRAME + ');this.n=0}process(i){const c=i[0][0];if(c)for(let k=0;k<c.length;k++){this.b[this.n++]=c[k];if(this.n===this.b.length){this.port.postMessage(this.b.slice());this.n=0}}return true}}registerProcessor("grab",G)';

export class Talk {
  constructor(net) {
    this.net = net; this.on = false; this.key = 0; this.who = new Map(); this.opus = false; this.canOpus = false; this.seq = 0; this.hang = 0; this.muted = new Set();
    (async () => { try { this.canOpus = !!(globalThis.AudioEncoder && globalThis.AudioDecoder) && (await AudioEncoder.isConfigSupported({ codec: 'opus', sampleRate: RATE, numberOfChannels: 1, bitrate: 24000 })).supported && (await AudioDecoder.isConfigSupported({ codec: 'opus', sampleRate: RATE, numberOfChannels: 1 })).supported; } catch { } this.tell(); })();
    net.on('mic', m => { const q = this.peer(m.id); q.on = m.on; q.opus = m.opus; this.show(); }).on('voice', b => this.hear(b)).on('chat', m => this.line(m)).on('talk', m => { $('talkl').replaceChildren(); m.chat.forEach(c => this.line(c, 1)); this.fire?.(m.plan); }).on('slow', () => this.note('Slow down a little.'));
    $('talkf').addEventListener('submit', e => { e.preventDefault(); const i = $('talki'), t = i.value.trim(); if (t) net.send({ t: 'chat', text: t }); i.value = ''; if (document.body.dataset.mode === 'play') this.close(); }); $('talki').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { this.close(); e.preventDefault(); } }); $('talki').addEventListener('keyup', e => e.stopPropagation());
    $('mic').addEventListener('click', () => { this.on ? this.stop() : this.start(); $('mic').blur(); }); const h = $('mich'); h.value = voice.how; h.addEventListener('change', () => { voice.how = h.value; save(); this.show(); }); this.show();
  }
  peer(id) { let q = this.who.get(id); if (!q) this.who.set(id, q = { id, at: 0, t: 0, opus: true, last: -1 }); return q; }
  crew(room) { for (const id of this.who.keys()) if (!room.players.some(p => p.id === id)) { this.who.get(id).dec?.close?.(); this.who.delete(id); } const n = room.players.length; if (n !== this.size) { this.size = n; this.tell(); } this.room = room; }
  tell() { if (this.net.room) this.net.send({ t: 'mic', on: this.on, opus: this.canOpus }); }

  /* ---------- written chat ---------- */
  line({ from, name, text }, old) { const d = document.createElement('p'), b = document.createElement('b'), i = this.net.room?.players.findIndex(p => p.id === from) ?? -1; b.textContent = name; b.style.color = CREWCOL[i] ?? '#cfd8d2'; d.append(b, ' ' + text); if (old) d.className = 'old'; else setTimeout(() => d.classList.add('old'), 9000); const l = $('talkl'); l.append(d); while (l.childElementCount > 40) l.firstChild.remove(); l.scrollTop = 1e6; if (!old && from !== this.net.id) this.ping?.(); }
  note(t) { const d = document.createElement('p'); d.className = 'note'; d.textContent = t; setTimeout(() => d.remove(), 6000); $('talkl').append(d); $('talkl').scrollTop = 1e6; }
  open() { document.body.classList.add('typing'); $('talki').focus(); $('talkl').scrollTop = 1e6; } close() { document.body.classList.remove('typing'); $('talki').blur(); this.closed?.(); }
  get typing() { return document.activeElement === $('talki'); }

  /* ---------- voice: out ---------- */
  sound() { if (!this.ctx) { this.ctx = new AudioContext({ sampleRate: RATE, latencyHint: 'interactive' }); this.out = this.ctx.createGain(); this.out.gain.value = voice.vol; const c = this.ctx.createDynamicsCompressor(); this.out.connect(c); c.connect(this.ctx.destination); } if (this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; }
  async start() {
    if (!navigator.mediaDevices?.getUserMedia || !globalThis.AudioWorkletNode) return this.note(isSecureContext ? 'This browser cannot use the microphone here.' : 'Browsers allow the microphone only on localhost and on the https link from npm run ngrok. Writing works everywhere.');
    try { this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); } catch (e) { return this.note(e.name === 'NotFoundError' ? 'No microphone was found.' : 'The microphone is blocked. Allow it in the address bar of the browser.'); }
    const c = this.sound(); if (!this.grab) { const u = URL.createObjectURL(new Blob([GRAB], { type: 'text/javascript' })); await (this.grab = c.audioWorklet.addModule(u)); URL.revokeObjectURL(u); } else await this.grab; this.src = c.createMediaStreamSource(this.stream); this.node = new AudioWorkletNode(c, 'grab', { numberOfOutputs: 0 }); this.node.port.onmessage = e => this.piece(e.data); this.src.connect(this.node); this.on = true; this.tell(); this.show();
  }
  stop() { this.on = false; this.src?.disconnect(); this.node?.disconnect(); this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; this.level = 0; this.tell(); this.show(); }
  piece(f) {
    let s = 0; for (let i = 0; i < f.length; i += 4) s += f[i] * f[i]; const rms = this.level = Math.sqrt(s / (f.length / 4)); this.floor = Math.min(.02, (this.floor ?? .004) + ((rms < (this.floor ?? .004) * 3 ? rms : this.floor ?? .004) - (this.floor ?? .004)) * .05); const loud = rms > Math.max(.009, this.floor * 2.6); this.hang = voice.how === 'hold' ? this.key ? 3 : this.hang - 1 : loud ? 7 : this.hang - 1; const me = this.peer(this.net.id); if (this.hang <= 0 || !this.on || !this.net.room) return; me.at = performance.now(); if ((this.net.room?.players.length ?? 1) < 2) return;
    if (this.canOpus && [...this.who.values()].every(q => q.id === this.net.id || q.opus !== false)) { this.enc ??= this.encoder(); const a = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: f.length, numberOfChannels: 1, timestamp: (this.ts = (this.ts ?? 0) + 60000), data: f }); this.enc.encode(a); a.close(); return; }
    const o = new Uint8Array(4 + f.length / 3); for (let i = 0; i < f.length / 3; i++) o[4 + i] = enc((f[i * 3] + f[i * 3 + 1] + f[i * 3 + 2]) / 3); this.post(o, 0);
  }
  post(o, codec) { o[0] = codec; o[1] = 0; o[2] = this.seq & 255; o[3] = this.seq++ >> 8 & 255; this.net.sendBin(o); }
  encoder() { let l = [], n = 0; const E = new AudioEncoder({ output: c => { const b = new Uint8Array(c.byteLength); c.copyTo(b); l.push(b); n += (c.duration ?? 20000) / 1000; if (n < 55) return; const o = new Uint8Array(4 + l.reduce((a, b) => a + b.length + 2, 0)); let k = 4; for (const b of l) { o[k] = b.length & 255; o[k + 1] = b.length >> 8; o.set(b, k + 2); k += b.length + 2; } l = []; n = 0; this.post(o, 1); }, error: () => { this.canOpus = false; this.enc = null; this.tell(); } }); E.configure({ codec: 'opus', sampleRate: RATE, numberOfChannels: 1, bitrate: 24000 }); return E; }

  /* ---------- voice: in ---------- */
  hear(buf) {
    const d = new DataView(buf), id = 'p' + d.getUint32(0, true), codec = d.getUint8(4), q = this.peer(id), data = new Uint8Array(buf, 8); q.at = performance.now(); if (this.muted.has(id)) return; const c = this.sound(); if (!q.gain) { q.gain = c.createGain(); q.clean = c.createGain(); q.radio = c.createGain(); const hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), sh = c.createWaveShaper(); hp.type = 'highpass'; hp.frequency.value = 420; lp.type = 'lowpass'; lp.frequency.value = 2900; sh.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.2) * .8); q.pan = c.createStereoPanner(); q.gain.connect(q.clean); q.clean.connect(q.pan); q.pan.connect(this.out); q.gain.connect(hp); hp.connect(lp); lp.connect(sh); sh.connect(q.radio); q.radio.connect(this.out); q.radio.gain.value = 0; }
    if (codec === 0) { const b = c.createBuffer(1, data.length, 16000), f = b.getChannelData(0); for (let i = 0; i < data.length; i++) f[i] = DEC[data[i]]; return this.play(q, b); }
    if (!this.canOpus) return; q.dec ??= (() => { const D = new AudioDecoder({ output: a => { const b = c.createBuffer(1, a.numberOfFrames, a.sampleRate); a.copyTo(b.getChannelData(0), { planeIndex: 0, format: 'f32-planar' }); a.close(); this.play(q, b); }, error: () => { q.dec = null; } }); D.configure({ codec: 'opus', sampleRate: RATE, numberOfChannels: 1 }); return D; })();
    for (let k = 0; k + 2 < data.length;) { const n = data[k] | data[k + 1] << 8; if (!n || k + 2 + n > data.length) break; try { q.dec.decode(new EncodedAudioChunk({ type: 'key', timestamp: q.ts = (q.ts ?? 0) + 20000, data: data.subarray(k + 2, k + 2 + n) })); } catch { q.dec = null; break; } k += 2 + n; }
  }
  play(q, b) { const c = this.ctx, now = c.currentTime; if (q.t < now + .02) q.t = now + .11; if (q.t > now + .7) return; const s = c.createBufferSource(); s.buffer = b; s.connect(q.gain); s.start(q.t); q.t += b.duration; q.heard = (q.heard ?? 0) + 1; }
  // Close by you hear a friend directly, from their side; further away they come over the radio.
  place(id, dist, side) { const q = this.who.get(id); if (!q?.gain) return; const r = clamp((dist - 14) / 22, 0, 1), t = this.ctx.currentTime; q.clean.gain.setTargetAtTime(1 - r, t, .12); q.radio.gain.setTargetAtTime(r * .85, t, .12); q.pan.pan.setTargetAtTime(clamp(side, -.8, .8), t, .12); }
  speaking(id) { return performance.now() - (this.who.get(id)?.at ?? 0) < 260; }
  mute(id) { this.muted.has(id) ? this.muted.delete(id) : this.muted.add(id); }
  show() { const b = $('mic'); b.textContent = this.on ? voice.how === 'hold' ? 'Hold C to talk' : 'Microphone is on' : 'Turn on microphone'; b.setAttribute('aria-pressed', this.on); $('mich').hidden = !this.on; }
}
