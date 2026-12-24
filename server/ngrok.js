// Opens a public ngrok link to the game that is already running on this computer.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const read = f => { try { const b = fs.readFileSync(f); return b.toString(b[0] === 0xff && b[1] === 0xfe ? 'utf16le' : 'utf8'); } catch { return ''; } };
const clean = v => v.trim().replace(/^(["'])(.*)\1$/, '$2').trim();
export function readEnv(text) { const o = {}; for (const l of text.replace(/^\uFEFF/, '').split(/\r?\n/)) { const m = /^\s*([A-Z_]+)\s*=(.*)$/.exec(l); if (m) o[m[1]] = clean(m[2]); } return o; }
// The token comes from the environment, then .env, then the settings of an ngrok program that is already set up.
export function settings(root, env = process.env, home = os.homedir()) {
  const file = readEnv(read(path.join(root, '.env'))); let token = env.NGROK_AUTHTOKEN || file.NGROK_AUTHTOKEN;
  if (!token) for (const d of [env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, 'ngrok'), path.join(home, 'Library/Application Support/ngrok'), path.join(home, '.config/ngrok')]) { const m = d && /^\s*authtoken:\s*(\S+)/m.exec(read(path.join(d, 'ngrok.yml'))); if (m) { token = clean(m[1]); break; } }
  return { token, domain: (env.NGROK_DOMAIN || file.NGROK_DOMAIN || '').replace(/^https?:\/\//, '').replace(/\/+$/, '') || undefined };
}
export async function openLink(port, root) {
  const { token, domain } = settings(root);
  if (!token) throw new Error('No ngrok token found. Get yours from\n    https://dashboard.ngrok.com/get-started/your-authtoken\n  then make a file called .env in the heist-game folder with this line:\n    NGROK_AUTHTOKEN=your_token');
  let sdk; try { sdk = (await import('@ngrok/ngrok')).default; } catch { throw new Error('The ngrok package did not load. Run npm install again. On Windows it also needs the\n  Microsoft Visual C++ Redistributable: https://aka.ms/vs/17/release/vc_redist.x64.exe'); }
  let timer; const slow = new Promise((_, no) => { timer = setTimeout(() => no(new Error('ngrok did not answer in 30 seconds. Check your internet connection.')), 30000); });
  try { const l = await Promise.race([sdk.forward({ addr: `localhost:${port}`, authtoken: token, ...(domain && { domain }) }), slow]); return l.url(); } finally { clearTimeout(timer); }
}
