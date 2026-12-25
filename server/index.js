// Serves the game and relays messages between the players of a room.
// The room's host browser simulates police, guards, traffic and the truck; every player simulates their own body and the vehicle they drive.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { WebSocketServer } from 'ws'; import os from 'node:os'; import zlib from 'node:zlib'; import { Rooms } from './rooms.js'; import { openLink } from './ngrok.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), PUBLIC = path.join(ROOT, 'public'), THREE = path.join(ROOT, 'node_modules/three');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.glb': 'model/gltf-binary', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
export function createServer() {
  const server = http.createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
    let u; try { u = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
    if (u === '/health') { res.writeHead(200).end('ok'); return; }
    if (u === '/link') { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify({ url: server.link || null })); return; } // public address for invites
    const vendor = u.startsWith('/vendor/three/'), base = vendor ? THREE : PUBLIC, file = path.normalize(path.join(base, vendor ? u.slice(13) : u === '/' ? 'index.html' : u));
    if (!file.startsWith(base + path.sep) || vendor && !/[\\/](build|examples[\\/]jsm)[\\/]/.test(file)) { res.writeHead(403).end(); return; }
    fs.stat(file, (e, st) => {
      if (e || !st.isFile()) { res.writeHead(404).end('Not found'); return; }
      const ext = path.extname(file), etag = `"${st.size}-${Math.round(st.mtimeMs)}"`, h = { 'content-type': TYPES[ext] || 'application/octet-stream', etag, 'cache-control': vendor ? 'public, max-age=604800' : 'no-cache', 'x-content-type-options': 'nosniff' };
      if (req.headers['if-none-match'] === etag) { res.writeHead(304, h).end(); return; }
      const zip = /\.(js|json|html|css)$/.test(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || ''); if (zip) h['content-encoding'] = 'gzip'; else h['content-length'] = st.size;
      res.writeHead(200, h); if (req.method === 'HEAD') { res.end(); return; } const f = fs.createReadStream(file); f.on('error', () => res.destroy()); zip ? f.pipe(zlib.createGzip()).pipe(res) : f.pipe(res);
    });
  });
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 64 * 1024, perMessageDeflate: { threshold: 200, zlibDeflateOptions: { level: 4 } } }), rooms = new Rooms(), socks = new Map();
  const send = (ws, m) => ws?.readyState === 1 && ws.send(typeof m === 'string' ? m : JSON.stringify(m));
  const cast = (room, m, except) => { const s = JSON.stringify(m); for (const id of room.players.keys()) if (id !== except) send(socks.get(id), s); };
  const lobby = room => cast(room, { t: 'lobby', room: rooms.view(room) });
  wss.on('error', () => { }); // the HTTP server reports the same error
  wss.on('connection', ws => {
    let room = null, me = null, tokens = 240, last = Date.now(); ws.alive = true; ws.on('pong', () => { ws.alive = true; });
    const leave = () => { if (!room) return; const r = room, id = me.id; room = me = null; socks.delete(id); const h = rooms.leave(r, id); cast(r, { t: 'left', id }); if (h) cast(r, { t: 'host', id: h }); lobby(r); };
    const enter = x => { if (x.error) return send(ws, { t: 'error', msg: x.error }); room = x.room; me = x.player; socks.set(me.id, ws); send(ws, { t: 'you', id: me.id }); lobby(room); };
    ws.on('message', (raw, bin) => {
      const now = Date.now(); tokens = Math.min(240, tokens + (now - last) * .16); last = now; if (bin || --tokens < 0) return; // drop floods
      let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
      if (!room) { if (m.t === 'create') enter(rooms.create(m.name)); else if (m.t === 'join') enter(rooms.join(m.code, m.name)); return; }
      switch (m.t) {
        case 'pick': if (!rooms.pick(room, me.id, m.char)) send(ws, { t: 'error', msg: 'Someone already chose that character.' }); lobby(room); break;
        case 'setup': if (rooms.setup(room, me.id, m)) lobby(room); break;
        case 'ready': rooms.ready(room, me.id, m.v); lobby(room); break;
        case 'start': if (rooms.start(room, me.id)) { cast(room, { t: 'start', room: rooms.view(room), seed: Math.floor(Math.random() * 1e9) }); } else send(ws, { t: 'error', msg: 'Everyone needs to be ready first.' }); break;
        case 'reopen': if (rooms.reopen(room, me.id)) lobby(room); break;
        case 's': if (room.started) cast(room, { t: 's', from: me.id, d: m.d }, me.id); break; // frequent state
        case 'w': if (room.started && me.id === room.host) cast(room, { t: 'w', d: m.d }, me.id); break; // the host's world state
        case 'e': { if (!room.started) break; const o = { t: 'e', from: me.id, k: String(m.k || '').slice(0, 20), d: m.d }; const to = m.to === 'host' ? room.host : m.to; if (to) { if (room.players.has(to)) send(socks.get(to), o); } else cast(room, o, me.id); break; }
        case 'leave': leave(); break;
      }
    });
    ws.on('close', leave); ws.on('error', () => { });
  });
  const beat = setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 20000); server.on('close', () => clearInterval(beat)); server.wss = wss; server.rooms = rooms; return server;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = +process.env.PORT || 3000, online = process.argv.includes('--ngrok'), server = createServer();
  server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `\n  Port ${port} is already in use. The game may be running in another window: close it, then try again.\n` : e); process.exit(1); });
  server.listen(port, async () => {
    console.log(`\n  Zero Trace is running\n\n  On this computer:  http://localhost:${port}`); for (const l of Object.values(os.networkInterfaces()).flat()) if (l.family === 'IPv4' && !l.internal) console.log(`  Same Wi-Fi:        http://${l.address}:${port}`);
    if (online) { try { server.link = await openLink(port, ROOT); console.log(`  Anywhere (ngrok):  ${server.link}`); } catch (e) { console.error(`\n  The ngrok link could not be opened. The game still works on the addresses above.\n  ${e.message}`); } }
    console.log('\n  Press Ctrl+C to stop.\n');
  });
}
