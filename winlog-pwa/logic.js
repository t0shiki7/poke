(function (g) {
  var WIN = [10, 13, 16, 19, 22];
  function winPt(n) { return WIN[Math.min(n, 5) - 1]; }
  function stats(init, res) {
    var rate = init, st = 0, best = 0, w = 0, d = 0, l = 0, last = 0, series = [init];
    res.forEach(function (r) {
      if (r === 'W') { w++; st++; best = Math.max(best, st); last = winPt(st); }
      else if (r === 'D') { d++; st = 0; last = 0; }
      else { l++; st = 0; last = -10; }
      rate += last; series.push(rate);
    });
    return { rate: rate, last: last, w: w, d: d, l: l, games: res.length, best: best, streak: st,
      winRate: w + l ? (w / (w + l) * 100).toFixed(2) : '0.00', series: series };
  }
  var api = { winPt: winPt, stats: stats };
  if (typeof module !== 'undefined') module.exports = api; else g.Logic = api;
})(this);
