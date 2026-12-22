// RUNO Qwicket: a cricket duel of cards. The bowler lays a delivery face down, the batter answers with a shot,
// then one die decides how it went. Two innings; 2 players, or 4 in two teams (0 and 2 against 1 and 3). Pure rules.
export const BALLS = { Y: 'ইয়র্কার', B: 'বাউন্সার', G: 'গুড লেংথ', F: 'ফুল টস', S: 'স্লোয়ার' };
export const SHOTS = { D: 'ডিফেন্স', V: 'ড্রাইভ', P: 'পুল', W: 'সুইপ', L: 'লফট' };
export const GRADE = { // delivery -> shot -> how well the shot suits the ball
  Y: { D: 'safe', V: 'bad', P: 'bad', W: 'ok', L: 'bad' }, B: { D: 'ok', V: 'bad', P: 'good', W: 'bad', L: 'ok' }, G: { D: 'safe', V: 'ok', P: 'ok', W: 'bad', L: 'bad' },
  F: { D: 'safe', V: 'good', P: 'ok', W: 'ok', L: 'good' }, S: { D: 'safe', V: 'bad', P: 'ok', W: 'good', L: 'ok' },
};
// the die, face 1..6, for each grade: runs, or 'W' for out
export const DIE = { good: [1, 2, 4, 4, 6, 6], ok: ['W', 0, 1, 1, 2, 4], bad: ['W', 'W', 0, 0, 1, 2], safe: [0, 0, 0, 1, 1, 2] };
export const COLOR = { Y: 'r', B: 'o', G: 'g', F: 'y', S: 'p', D: 'b', V: 'g', P: 'r', W: 'y', L: 'p' };
const HIDDEN = id => ({ id, c: 'x', v: 'back' });
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export class Game {
  constructor({ n = 2, rnd = Math.random, rules = 'classic' } = {}) {
    n = n === 4 ? 4 : 2; const quick = rules === 'quick';
    Object.assign(this, { n, rnd, rules, balls: quick ? 12 : 18, wickets: quick ? 2 : 3, hand: 4, round: 1, over: false, winner: -1, winners: [], gained: 0, prize: 0,
      inn: 0, bat: Math.floor(rnd() * 2), runs: [0, 0], out: [0, 0], faced: [0, 0], target: null, pending: null, shown: [], nextId: 1, last: null, phase: 'bowl', turn: 0, striker: 0, bowler: 0 });
    this.hands = Array.from({ length: n }, () => []);
    this.startInnings();
  }
  team(p) { return p % 2; }
  members(t) { return [...Array(this.n).keys()].filter(p => p % 2 === t); }
  deal(p) { const keys = Object.keys(this.team(p) === this.bat ? SHOTS : BALLS); while (this.hands[p].length < this.hand) { const v = keys[Math.floor(this.rnd() * keys.length)]; this.hands[p].push({ id: this.nextId++, c: COLOR[v], v }); } }
  startInnings() {
    for (let p = 0; p < this.n; p++) { this.hands[p] = []; this.deal(p); }
    const b = this.members(this.bat), w = this.members(1 - this.bat);
    this.striker = b[0]; this.bowler = w[0]; this.phase = 'bowl'; this.turn = this.bowler; this.pending = null; this.shown = [];
  }
  oversText(t = this.bat) { const f = this.faced[t]; return `${Math.floor(f / 6)}.${f % 6}`; }
  bowl(p, k) {
    if (this.over || this.phase !== 'bowl' || p !== this.bowler) return false;
    const h = this.hands[p], i = h.findIndex(c => c.id === k); if (i < 0) return false;
    this.pending = h.splice(i, 1)[0]; this.deal(p); this.shown = [];
    this.phase = 'bat'; this.turn = this.striker; this.last = { p, bowled: true }; return { bowled: true };
  }
  batShot(p, k) {
    if (this.over || this.phase !== 'bat' || p !== this.striker) return false;
    const h = this.hands[p], i = h.findIndex(c => c.id === k); if (i < 0) return false;
    const shot = h.splice(i, 1)[0], ball = this.pending, grade = GRADE[ball.v][shot.v], die = 1 + Math.floor(this.rnd() * 6), r = DIE[grade][die - 1];
    this.deal(p); this.pending = null; this.shown = [{ p: this.bowler, card: ball }, { p, card: shot }];
    const t = this.bat; this.faced[t]++;
    const res = { die, ball, shot, grade, runs: r === 'W' ? 0 : r, out: r === 'W', bowler: this.bowler, batter: p };
    if (res.out) this.out[t]++; else this.runs[t] += r;
    const b = this.members(t);
    if (b.length > 1 && (res.out || r % 2 === 1)) this.striker = b[(b.indexOf(this.striker) + 1) % b.length]; // a single, a three or a wicket: the other batter faces
    const overDone = this.faced[t] % 6 === 0;
    if (overDone) { const w = this.members(1 - t); this.bowler = w[(w.indexOf(this.bowler) + 1) % w.length]; res.overDone = true; this.round++; }
    const done = this.faced[t] >= this.balls || this.out[t] >= this.wickets, chased = this.inn === 1 && this.runs[t] > this.runs[1 - t];
    this.last = { p, ...res, ball: ball.v, shot: shot.v };
    if (this.inn === 1 && (done || chased)) { this.finish(); res.end = true; return res; }
    if (done) { this.inn = 1; this.target = this.runs[t] + 1; this.bat = 1 - t; res.innings = true; this.startInnings(); return res; }
    this.phase = 'bowl'; this.turn = this.bowler; return res;
  }
  finish() {
    const [a, b] = this.runs; this.phase = 'over'; this.over = true;
    this.winners = a === b ? [...Array(this.n).keys()] : this.members(a > b ? 0 : 1); this.winner = this.winners[0]; this.turn = this.winner;
    this.gained = Math.max(...this.runs); this.prize = Math.max(20, this.gained * 2);
  }
  snapshot() { const { rnd, ...s } = this; return JSON.parse(JSON.stringify(s)); }
  static fromSnapshot(s, rnd = Math.random) { const g = Object.create(Game.prototype); Object.assign(g, JSON.parse(JSON.stringify(s)), { rnd }); return g; }
}

// your own cards only; the delivery stays face down until it is played at, except for the bowler
export function viewFor(g, me) {
  const s = g.snapshot(); s.hands = s.hands.map((h, q) => q === me ? h : h.map(c => HIDDEN(c.id)));
  if (s.pending && me !== s.bowler) s.pending = HIDDEN(s.pending.id);
  return s;
}
export const adopt = s => Game.fromSnapshot(s);
export function legal(g, p) {
  if (g.over || p !== g.turn) return [];
  return g.hands[p].map(c => ({ t: g.phase === 'bowl' ? 'bowl' : 'bat', k: c.id }));
}
// expected runs of a shot when the delivery is unknown (a wicket costs about 8 runs)
const EV = Object.fromEntries(Object.keys(SHOTS).map(s => [s, Object.keys(BALLS).reduce((a, b) => a + DIE[GRADE[b][s]].reduce((x, r) => x + (r === 'W' ? -8 : r), 0) / 6, 0) / 5]));
export function think(g, rnd = Math.random) {
  if (g.over) return null; const p = g.turn, h = g.hands[p]; if (!h.length) return null;
  if (g.phase === 'bowl') { // a delivery that is hard on most shots, but not always the same one
    const hard = c => Object.keys(SHOTS).reduce((a, s) => a + DIE[GRADE[c.v][s]].reduce((x, r) => x + (r === 'W' ? 8 : -r), 0), 0);
    const pick = [...h].sort((a, b) => hard(b) - hard(a))[rnd() < .7 ? 0 : Math.floor(rnd() * h.length)]; return { t: 'bowl', k: pick.id };
  }
  const t = g.bat, need = g.target ? g.target - g.runs[t] : 0, left = g.balls - g.faced[t], push = g.inn === 1 && need > left * 1.5;
  const score = c => EV[c.v] + (push && c.v !== 'D' ? 2 : 0) + (!push && g.out[t] === g.wickets - 1 && c.v === 'D' ? 1.5 : 0) + rnd() * 1.2;
  const best = [...h].sort((a, b) => score(b) - score(a))[0]; return { t: 'bat', k: best.id };
}
export function applyMove(g, p, a) {
  if (!a || typeof a.t !== 'string') return false;
  if (a.t === 'bowl') return g.bowl(p, a.k);
  if (a.t === 'bat') return g.batShot(p, a.k);
  return false;
}
export function sanitize(m) { const t = String(m?.t || ''); return t === 'bowl' || t === 'bat' ? { t, k: m.k | 0 } : null; }
export function waitFor(g, a, res) { if (a.t === 'deal') return 1500; if (a.t === 'bowl') return 700; return 1900 + (res?.out ? 700 : 0) + (res?.runs >= 4 ? 600 : 0) + (res?.innings ? 1500 : 0); }
export const GAME = { id: 'qwicket', min: 2, max: 4, modes: [2, 4], mode: 2 };
export const VARIANTS = ['classic', 'quick'];
export const create = ({ n, rnd, rules }) => new Game({ n, rnd, rules });
