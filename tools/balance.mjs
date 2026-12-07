// 직업 밸런스 시뮬레이션: 서버 판정용 엔진(engine.js)으로 모든 직업 짝을 자리 바꿔 N판씩 봇끼리 둔다.
// 사용: python3 tools/build_engine.py && N=10 LV=normal node tools/balance.mjs
//   N   짝마다 판 수(기본 8)   LV  봇 수준 easy|normal|hard(기본 normal, hard는 많이 느리다)
// 출력: 승률 높은 순, 판당 평균 턴, 가장 약한 상대 셋
import * as E from '../supabase/functions/duel/engine.js';
const N = +(process.env.N || 8), LV = process.env.LV || 'normal', ids = E.CLASS_IDS.filter(c => !E.CLS[c].boss);
const st = {}; ids.forEach(c => { st[c] = { w: 0, d: 0, l: 0, t: 0, vs: {} }; });
let errs = 0;
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) for (let n = 0; n < N; n++) {
  const [a, b] = n % 2 ? [ids[j], ids[i]] : [ids[i], ids[j]];
  try {
    let s = E.newGame({ a, b }), t = 0;
    while (!s.winner && t < 40) { s = E.resolve(s, { a: E.botPlan(s, 'a', LV), b: E.botPlan(s, 'b', LV) }) || s; t++; }
    for (const [k, c, o] of [['a', a, b], ['b', b, a]]) {
      const r = s.winner === k ? 'w' : s.winner === 'draw' || !s.winner ? 'd' : 'l'; st[c][r]++; st[c].t += t;
      const v = st[c].vs[o] = st[c].vs[o] || [0, 0]; v[0] += r === 'w' ? 1 : r === 'd' ? 0.5 : 0; v[1]++;
    }
  } catch (e) { errs++; }
}
const rows = ids.map(c => { const g = st[c], n = g.w + g.d + g.l; return [c, (g.w + g.d / 2) / n, g, n]; }).sort((x, y) => y[1] - x[1]);
for (const [c, wr, g, n] of rows) {
  const worst = Object.entries(g.vs).map(([o, v]) => [o, v[0] / v[1]]).sort((x, y) => x[1] - y[1]).slice(0, 3).map(([o, r]) => o + ' ' + Math.round(r * 100)).join(', ');
  console.log(c.padEnd(13), String(Math.round(wr * 100)).padStart(3) + '%', ('W' + g.w + ' D' + g.d + ' L' + g.l).padEnd(16), 'turns', (g.t / n).toFixed(1), ' worst vs:', worst);
}
console.log('errors', errs, 'games', ids.length * (ids.length - 1) / 2 * N, 'level', LV);
