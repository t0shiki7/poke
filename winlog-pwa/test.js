const assert = require('assert'), L = require('./logic.js');
const run = (init, s) => L.stats(init, s.split(''));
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
console.log('OK: すべてのテストに成功');
