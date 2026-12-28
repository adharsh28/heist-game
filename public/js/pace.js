// Decides how sharp the picture can be. It looks at the last frames and answers with a new sharpness (k: 1 = the resolution of the level),
// 'down' (this level is too much for the computer) or 'up' (there is plenty of room for the next level). It draws nothing itself, so it can be tested alone.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), SPAN = 36, FLOOR = .6;
export class Pace {
  constructor(k = 1) { this.wait = 4; this.rest = 50; this.start(k); }
  start(k = 1) { this.k = k; this.f = []; this.busy = this.sum = 0; this.slow = this.good = this.top = this.hold = 0; this.since = 99; this.from = this.was = null; }
  // ms: time since the last frame. busy: how long the processor worked on it. auto: may the picture be softer or sharper than the level? cap: the sharpest that makes sense on this screen.
  frame(ms, busy, { auto = true, cap = 1, play = true, lowest = false } = {}) {
    this.f.push(ms); this.busy += busy; this.sum += ms; const n = this.f.length; if (n < SPAN && (n < 8 || this.sum < 1500)) return null; // very slow computers do not have to wait for all 36
    const l = this.f.sort((a, b) => a - b).slice(0, n - Math.max(1, Math.round(n / 12))), t = l.reduce((a, b) => a + b, 0) / l.length, work = this.busy / n; this.f = []; this.busy = this.sum = 0; this.since++; if (this.hold) this.hold--; // single hitches do not count
    const set = k => { k = clamp(k, FLOOR, Math.max(1, cap)); this.good = this.slow = this.top = 0; if (Math.abs(k - this.k) < .004) return null; return this.k = k; };
    if (this.k > Math.max(1, cap) + .004) return set(cap);
    if (t > 150 && auto && !lowest) { if (++this.slow > 1) { this.slow = 0; return 'down'; } return null; } // hopeless: do not try softer pictures first
    // Quick steering comes first: Automatic wants more than 48 pictures a second, and gives that up only when the picture would get too soft.
    const late = t > (auto && this.k > .8 ? 20.5 : 25);
    if (late && !this.hold && this.k > FLOOR) { if (this.since < 4 && this.was) { this.wait = Math.min(120, this.wait * 2); const k = this.was; this.was = null; return set(k); } this.from ??= { k: this.k, t }; return set(this.k * clamp(Math.sqrt(15.5 / t), .75, .95)); }
    // A softer picture did not help at all, so the graphics chip is not what holds the game up: give the sharp picture back.
    if (late && this.from && this.k <= FLOOR && t > this.from.t * .93) { const k = this.from.k; this.from = null; this.hold = this.rest; this.rest = Math.min(800, this.rest * 2); return set(k); }
    this.from = null; // About 33 with an idle processor is a browser that saves battery: a lower level would not change that.
    if (t > 32) { this.good = this.top = 0; if ((this.k <= FLOOR || this.hold && (work > 14 || t > 36)) && ++this.slow > 3) { this.slow = 0; return 'down'; } return null; }
    this.slow = 0; if (t >= 18) { this.good = this.top = 0; return null; }
    if (this.k < cap - .004) { if (++this.good <= this.wait) return null; this.was = this.k; this.since = 0; return set(this.k * 1.1); }
    if (play && cap >= 1.3 && ++this.top > 40) { this.top = 0; return 'up'; } return null;
  }
}
