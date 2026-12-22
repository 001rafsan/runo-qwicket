// What Qwicket shows: the score, who bats and bowls, your cards, the face-down delivery and a shot guide
import { BALLS, SHOTS, GRADE } from './engine.js';
import { TEAM } from './board.js';
const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const TN = ['লাল দল', 'নীল দল'], GN = { good: 'দারুণ শট', ok: 'চলনসই', bad: 'ভুল শট', safe: 'নিরাপদ' };
const GUIDE = '<h4>শট গাইড</h4>বাউন্সারে <b>পুল</b> · ফুল টসে <b>ড্রাইভ</b> বা <b>লফট</b><br>স্লোয়ারে <b>সুইপ</b> · ইয়র্কার আর গুড লেংথে <b>ডিফেন্স</b> নিরাপদ<br>ছক্কা চেলে ঠিক হয় ফল: ভালো শটে বড় রান, ভুল শটে আউটের ভয়';
export default {
  tapRolls: false,
  badge(G, p) { const t = p % 2; return G.faced[t] || t === G.bat ? `${bn(G.runs[t])}/${bn(G.out[t])}` : ''; },
  made: (G, p) => G.bat === p % 2,
  color: (G, p) => TEAM[p % 2],
  status(G, p, me, on) { if (G.over) return TN[p % 2]; if (p === G.striker) return on ? 'শট বাছছে' : 'ব্যাটার'; if (p === G.bowler) return on ? 'বল করছে' : 'বোলার'; return p % 2 === G.bat ? 'নন-স্ট্রাইকার' : 'ফিল্ডার'; },
  score(G, name, me) {
    const t = G.bat, L = G.last;
    let s = `<b>${TN[t]} ব্যাট করছে</b> ${bn(G.runs[t])}/${bn(G.out[t])} · ওভার ${bn(G.oversText())}/${bn(G.balls / 6)}`;
    s += G.target ? `<br>লক্ষ্য ${bn(G.target)} · দরকার ${bn(Math.max(0, G.target - G.runs[t]))} রান, ${bn(G.balls - G.faced[t])} বলে` : `<br>প্রথম ইনিংস · ${bn(G.wickets)} উইকেট`;
    if (L?.grade) s += `<br>আগের বল: ${BALLS[L.ball]} বনাম ${SHOTS[L.shot]} → <b>${L.out ? 'আউট' : bn(L.runs) + ' রান'}</b>`;
    return s + `<br>তুমি: ${TN[me % 2]}`;
  },
  buttons: () => [],
  cards(G, me) {
    const trick = G.pending ? [{ p: G.bowler, card: G.pending.v ? G.pending : G.pending }] : G.shown;
    return { hands: G.hands.map((h, q) => q === me ? h : h.map(c => ({ id: c.id, c: 'x', v: 'back' }))), trick: trick.map(x => ({ p: x.p, card: G.pending && x.card === G.pending && me !== G.bowler ? { id: x.card.id, c: 'x', v: 'back' } : x.card })) };
  },
  cardAct(G, me, i) { const c = G.hands[me]?.[i]; if (!c || G.over || G.turn !== me) return null; return { t: G.phase === 'bowl' ? 'bowl' : 'bat', k: c.id }; },
  info(G, me) { return G.turn === me && !G.over && G.phase === 'bat' ? GUIDE : null; },
  why: () => 'এখন তোমার পালা নয়',
  botWait: G => G.phase === 'bowl' ? 700 : 900,
  async show(ctx, p, a, res) {
    const { sfx } = ctx; if (!res) return;
    if (a.t === 'bowl') { sfx.card(); ctx.say(p, 'বল ছুড়লাম!'); return; }
    sfx.play(); ctx.say(res.bowler, BALLS[res.ball.v]); ctx.say(p, `${SHOTS[res.shot.v]} · ${GN[res.grade]}`);
    if (res.out) { sfx.hit(3); ctx.burst('আউট!', '#ff5a6e'); ctx.act(p, 'cry', 1.3); ctx.act(res.bowler, 'joy', 1); }
    else if (res.runs === 6) { sfx.uno(); ctx.burst('ছক্কা!', '#ffe14a'); ctx.act(p, 'joy', 1.2); }
    else if (res.runs === 4) { sfx.special(); ctx.burst('চার!', '#7fe0ff'); ctx.act(p, 'joy', .8); }
    else if (!res.runs) ctx.toast('ডট বল');
    if (res.overDone && !res.end) ctx.note('ওভার শেষ', 1500);
    if (res.innings) { await ctx.sleep(900); ctx.burst('ইনিংস বদল', '#fff'); ctx.toast(`লক্ষ্য ${bn(ctx.G.target)} রান`, 2600); }
    await ctx.sleep(300);
  },
  end(G, me, name) {
    const tie = G.runs[0] === G.runs[1];
    const rows = [...Array(G.n).keys()].sort((a, b) => G.runs[b % 2] - G.runs[a % 2]).map(p => [p, `${bn(G.runs[p % 2])}/${bn(G.out[p % 2])}`, TN[p % 2]]);
    return { title: tie ? 'ম্যাচ টাই!' : null, rows, goal: `${TN[0]} ${bn(G.runs[0])} · ${TN[1]} ${bn(G.runs[1])}` };
  },
};
