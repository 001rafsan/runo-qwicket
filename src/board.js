// The Qwicket ground: an oval with the pitch, stumps at both ends, the batter and the bowler as pawns,
// a scoreboard standing at the far rope, a ball that flies and a die that decides each ball.
import { THREE, PI, V, INK, lights, slab, piece, recolor, clock, hop, pulse, boardRoot, inkText, sign, die as makeDie } from './kit3d.js';

export const TEAM = ['#e5233a', '#1f78e0'];
const W = 6.4, D = 4.2, bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
function paint(g, w, h) {
  g.fillStyle = '#1d6b34'; g.fillRect(0, 0, w, h);
  g.save(); g.beginPath(); g.ellipse(w / 2, h / 2, w * .49, h * .485, 0, 0, 7); g.clip();
  for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#41b052' : '#38a148'; g.beginPath(); g.ellipse(w / 2, h / 2, w * .49 * (1 - i / 14), h * .485 * (1 - i / 14), 0, 0, 7); g.fill(); }
  g.restore(); g.lineWidth = 9; g.strokeStyle = INK; g.beginPath(); g.ellipse(w / 2, h / 2, w * .49, h * .485, 0, 0, 7); g.stroke();
  g.strokeStyle = '#fff'; g.lineWidth = 6; g.setLineDash([18, 14]); g.beginPath(); g.ellipse(w / 2, h / 2, w * .25, h * .3, 0, 0, 7); g.stroke(); g.setLineDash([]);
  const pw = w * .09, ph = h * .5; g.fillStyle = '#d9b77a'; g.fillRect(w / 2 - pw / 2, h / 2 - ph / 2, pw, ph); g.lineWidth = 6; g.strokeStyle = INK; g.strokeRect(w / 2 - pw / 2, h / 2 - ph / 2, pw, ph);
  g.strokeStyle = '#fff'; g.lineWidth = 5; for (const y of [h / 2 - ph * .4, h / 2 + ph * .4]) { g.beginPath(); g.moveTo(w / 2 - pw * .7, y); g.lineTo(w / 2 + pw * .7, y); g.stroke(); }
  g.save(); g.globalAlpha = .9; inkText(g, 'QWICKET', w * .22, h * .5, 70, '#fff06a'); inkText(g, 'RUNO', w * .78, h * .5, 70, '#fff'); g.restore();
}
export function createBoard({ scene, camera }) {
  lights(scene);
  const root = boardRoot(scene, .3), C = clock(); slab(root, W, D, paint, { edge: '#163a20' });
  const end = s => V(0, .13, s * D * .21); // s = 1 near you, -1 far
  const stumpsAt = s => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const k = piece('#f4e2b8', 'cyl', { scale: .5 }); k.scale.set(.3, 1, .3); k.position.set((i - 1) * .09, 0, 0); g.add(k); } g.position.copy(end(s)); g.position.z += s * .18; root.add(g); return g; };
  const stumps = [stumpsAt(1), stumpsAt(-1)];
  const batter = piece(TEAM[0], 'pawn', { scale: .95 }), runner = piece(TEAM[0], 'pawn', { scale: .8 }), bowler = piece(TEAM[1], 'pawn', { scale: .95 });
  root.add(batter, runner, bowler); runner.visible = false;
  const ball = piece('#d4142f', 'ball', { scale: .4 }); ball.visible = false; root.add(ball);
  const board = sign((g, w, h) => {}, { w: 2.2, h: .75, px: 600 }); board.position.set(0, .75, -D / 2 - .05); root.add(board);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.34, .88, .06), new THREE.MeshBasicMaterial({ color: INK })); frame.position.set(0, .75, -D / 2 - .09); root.add(frame);
  const legs = [-.9, .9].map(x => { const l = new THREE.Mesh(new THREE.BoxGeometry(.08, .4, .08), new THREE.MeshBasicMaterial({ color: INK })); l.position.set(x, .2, -D / 2 - .09); root.add(l); return l; });
  const dice = makeDie(root, C, { size: .34 }); dice.mesh.position.set(1.25, .4, .9);
  let flip = 1; // the batter always stands at your end when your team bats
  function score(G) {
    board.userData.redraw((g, w, h) => {
      g.fillStyle = '#0d0c10'; g.fillRect(0, 0, w, h); const t = G.bat;
      g.fillStyle = TEAM[t]; g.fillRect(0, 0, 18, h);
      inkText(g, `${bn(G.runs[t])}/${bn(G.out[t])}`, w * .3, h * .45, 92, '#fff06a');
      g.font = '600 40px "Anek Bangla",sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(`ওভার ${bn(G.oversText())}/${bn(G.balls / 6)}`, w * .72, h * .32);
      g.fillText(G.target ? `লক্ষ্য ${bn(G.target)}` : `ইনিংস ১`, w * .72, h * .7);
    });
  }
  async function fly(runs, s) {
    const a = end(s).clone(); a.y = .35; const ang = (Math.random() - .5) * 2.6, b = V(Math.sin(ang) * W * .52, .3, -s * Math.cos(ang) * D * .5);
    ball.visible = true; await C.tween(runs === 6 ? .95 : .7, e => { ball.position.lerpVectors(a, b, e); ball.position.y = .35 + Math.sin(PI * e) * (runs === 6 ? 2.1 : .2); }); ball.visible = false;
  }
  async function bowled(s) { const k = stumps[s > 0 ? 0 : 1].children; await C.tween(.5, e => k.forEach((x, i) => { x.rotation.z = (i - 1) * e * 1.2; x.rotation.x = s * e; x.position.y = Math.sin(PI * e) * .25; })); await C.wait(.5); k.forEach(x => { x.rotation.set(0, 0, 0); x.position.y = 0; }); }
  async function deliver(s) { const a = end(-s).clone(), b = end(s).clone(); a.y = b.y = .3; ball.visible = true; await C.tween(.45, e => { ball.position.lerpVectors(a, b, e); ball.position.y = .3 + Math.abs(Math.sin(PI * e * 1.3)) * .25; }); ball.visible = false; }
  async function run(n, s) { for (let i = 0; i < Math.min(n, 3); i++) { const to = i % 2 ? end(s) : end(-s); await hop(C, batter, to.clone().setX(.22), { dur: .32, h: .12 }); } }
  function place(G, me) {
    flip = G.bat === me % 2 ? 1 : -1; const bt = TEAM[G.bat], bw = TEAM[1 - G.bat];
    recolor(batter, bt); recolor(bowler, bw); recolor(runner, bt);
    batter.position.copy(end(flip)).setX(.22); bowler.position.copy(end(-flip)).setX(-.2); runner.visible = G.n === 4; runner.position.copy(end(-flip)).setX(.3);
    score(G);
  }
  return {
    root,
    async sync(G, me, { instant = false, res, a } = {}) {
      if (!instant && res && a?.t === 'bat') {
        await deliver(flip);
        const jobs = []; if (res.out) jobs.push(bowled(flip)); else if (res.runs >= 4) jobs.push(fly(res.runs, flip)); else if (res.runs > 0) jobs.push(run(res.runs, flip));
        await Promise.all(jobs);
      }
      place(G, me);
    },
    hilite(G, me, on) { batter.userData.ring.visible = on && G.phase === 'bat'; bowler.userData.ring.visible = on && G.phase === 'bowl'; },
    async roll(v, ms) { await dice.roll(v, ms); },
    show(v) { dice.show(v); },
    update(dt, T) { C.update(dt); pulse([batter, bowler], T); },
    clear() { batter.userData.ring.visible = bowler.userData.ring.visible = false; },
  };
}
