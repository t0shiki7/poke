const assert = require('assert'), L = require('./logic.js');
const run = (init, s) => L.stats(init, s.split(''));

// 既存の単日計算テスト
let t = run(1000, 'WWWWW');                       // 5連勝 = +80
assert.strictEqual(t.rate - 1000, 80); assert.strictEqual(t.streak, 5);
t = run(1000, 'WDW');                             // 勝・分・勝 = +20、連勝1
assert.strictEqual(t.rate - 1000, 20); assert.strictEqual(t.streak, 1); assert.strictEqual(t.last, 10);
t = run(1000, 'WWWL');                            // 勝3負1 = 75.00%
assert.strictEqual(t.winRate, '75.00'); assert.strictEqual(t.rate - 1000, 29);
assert.strictEqual(t.last, -10); assert.strictEqual(t.streak, 0); assert.strictEqual(t.best, 3);
assert.strictEqual(run(0, 'WWWWWW').last, 22);    // 6連勝目も+22
assert.strictEqual(run(0, 'DD').winRate, '0.00'); // 勝敗なし
assert.strictEqual(run(0, '').winRate, '0.00');
assert.strictEqual(run(0, 'WWL').winRate, '66.67');
assert.deepStrictEqual(run(5, 'LL').series, [5, -5, -15]); // マイナスのレート
t = run(0, 'WWWLWW'); assert.strictEqual(t.best, 3); assert.strictEqual(t.streak, 2);
assert.deepStrictEqual(L.stats(0, 'WWWL'.split('').slice(0, -1)), run(0, 'WWW')); // 1つ戻す
const a = run(1000, 'WWL'), b = run(500, 'WWL'); // 初期レート変更
assert.strictEqual(a.rate - b.rate, 500); assert.strictEqual(a.winRate, b.winRate); assert.strictEqual(a.best, b.best);

// 日付ユーティリティ
assert.strictEqual(L.addDays('2026-12-21', -20), '2026-12-01');
assert.strictEqual(L.addDays('2026-03-01', -1), '2026-02-28');
assert.strictEqual(L.addDays('2024-03-01', -1), '2024-02-29'); // うるう年
assert.strictEqual(L.addDays('2026-01-01', -1), '2025-12-31'); // 年またぎ
assert.strictEqual(L.isDateKey('2026-02-29'), false);
assert.strictEqual(L.isDateKey('2026-12-15'), true);

// 日またぎのレート・連勝引継ぎ（3連勝引継ぎ + 今日2連勝 -> best=5, streak=5）
let st = {
  v: 2, init: 1000, archived: { delta: 0, streak: 0 },
  days: { '2026-12-14': ['W', 'W', 'W'], '2026-12-15': ['W', 'W'] }
};
let tl = L.timeline(st, '2026-12-15');
assert.strictEqual(tl.windowDates.length, 21);
assert.strictEqual(tl.windowDates[0], '2026-11-25');
assert.strictEqual(tl.windowDates[20], '2026-12-15');
assert.strictEqual(tl.byDate['2026-12-14'].rate, 1039); // +10+13+16
assert.strictEqual(tl.byDate['2026-12-14'].best, 3);
assert.strictEqual(tl.byDate['2026-12-15'].startRate, 1039);
assert.strictEqual(tl.byDate['2026-12-15'].rate, 1080); // +19+22
assert.strictEqual(tl.byDate['2026-12-15'].delta, 41);
assert.strictEqual(tl.byDate['2026-12-15'].last, 22);
assert.strictEqual(tl.byDate['2026-12-15'].best, 5);
assert.strictEqual(tl.byDate['2026-12-15'].streak, 5);

// 0試合の日を挟んだ引継ぎ & 引継ぎ後の敗北
st = {
  v: 2, init: 1000, archived: { delta: 0, streak: 0 },
  days: { '2026-12-13': ['W', 'W', 'W'], '2026-12-15': ['W', 'L'] }
};
tl = L.timeline(st, '2026-12-15');
assert.strictEqual(tl.byDate['2026-12-14'].games, 0);
assert.strictEqual(tl.byDate['2026-12-14'].count, 0);
assert.strictEqual(tl.byDate['2026-12-14'].last, null);
assert.strictEqual(tl.byDate['2026-12-14'].rate, 1039);
assert.strictEqual(tl.byDate['2026-12-14'].streak, 3);
assert.strictEqual(tl.byDate['2026-12-14'].best, 3);
assert.deepStrictEqual(tl.byDate['2026-12-14'].series, [1039]);
assert.strictEqual(tl.byDate['2026-12-15'].rate, 1048); // +19 - 10
assert.strictEqual(tl.byDate['2026-12-15'].best, 4);
assert.strictEqual(tl.byDate['2026-12-15'].streak, 0);

// 過去日 Undo による翌日以降の連鎖再計算
st = {
  v: 2, init: 1000, archived: { delta: 0, streak: 0 },
  days: { '2026-12-14': ['W', 'W', 'W'], '2026-12-15': ['W'] }
};
assert.strictEqual(L.timeline(st, '2026-12-15').latest.last, 19); // 4連勝目
st.days['2026-12-14'].pop();                                     // 過去日を1つ戻す
tl = L.timeline(st, '2026-12-15');
assert.strictEqual(tl.byDate['2026-12-14'].rate, 1023);          // +10+13
assert.strictEqual(tl.byDate['2026-12-15'].last, 16);            // 3連勝目に再計算
assert.strictEqual(tl.byDate['2026-12-15'].rate, 1039);

// 手動ズレ補正イベント（勝率・連勝不変、last/delta/points/items反映）
let ds = L.dayStats(1000, 1, ['W', { adj: 15 }, 'W']);
assert.strictEqual(ds.games, 2);
assert.strictEqual(ds.count, 3);
assert.strictEqual(ds.w, 2);
assert.strictEqual(ds.streak, 3);         // 1 -> 2(+13) -> adj(+15, streak不変) -> 3(+16)
assert.strictEqual(ds.best, 3);
assert.strictEqual(ds.rate, 1044);        // 1000 + 13 + 15 + 16
assert.strictEqual(ds.delta, 44);
assert.strictEqual(ds.winRate, '100.00');
assert.deepStrictEqual(ds.points, [
  { x: 0, y: 1000 },
  { x: 1, y: 1013 },
  { x: 1, y: 1028, adj: 15 },
  { x: 2, y: 1044 }
]);
assert.deepStrictEqual(ds.items, [
  { type: 'W', pt: 13 },
  { type: 'A', pt: 15 },
  { type: 'W', pt: 16 }
]);

// 補正直後の last は補正値、試合0件でも count=1 となり Undo 可能
ds = L.dayStats(1000, 2, [{ adj: -12 }]);
assert.strictEqual(ds.games, 0);
assert.strictEqual(ds.count, 1);
assert.strictEqual(ds.last, -12);
assert.strictEqual(ds.rate, 988);
assert.strictEqual(ds.streak, 2);

// 21日境界の prune で補正イベントも archived.delta へ畳み込み（不正値は除外）
st = {
  v: 2, init: 1000, archived: { delta: 0, streak: 0 },
  days: {
    '2026-11-30': ['W', { adj: 20 }, 'W', 'W'], // 21日前 -> +10+20+13+16 = +59, streak 3
    '2026-12-01': ['W', { adj: 0 }, { adj: 1.5 }], // 不正な adj は除外
    '2026-12-21': ['W', { adj: -5 }],              // 今日 -> +22-5 = +17, streak 5
    '2026-12-10': []
  }
};
const pruned = L.prune(st, '2026-12-21');
assert.strictEqual(pruned.days['2026-11-30'], undefined);
assert.strictEqual(pruned.days['2026-12-10'], undefined);
assert.deepStrictEqual(pruned.days['2026-12-01'], ['W']);
assert.deepStrictEqual(pruned.days['2026-12-21'], ['W', { adj: -5 }]);
assert.deepStrictEqual(pruned.archived, { delta: 59, streak: 3 });
tl = L.timeline(pruned, '2026-12-21');
assert.strictEqual(tl.latest.rate, 1095);          // 1000 + 59 + 19 + 22 - 5
assert.strictEqual(tl.latest.last, -5);
assert.strictEqual(tl.latest.streak, 5);

// 剪定後に初期レートを +200 スライドすると全日程が +200 シフト
pruned.init = 1200;
tl = L.timeline(pruned, '2026-12-21');
assert.strictEqual(tl.byDate['2026-12-01'].startRate, 1259);
assert.strictEqual(tl.byDate['2026-12-21'].rate, 1295);

console.log('OK: すべてのテストに成功');