(function (g) {
  var WIN = [10, 13, 16, 19, 22];
  var KEEP_DAYS = 21;

  function winPt(n) { return WIN[Math.min(n, 5) - 1]; }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function dateKey(d) {
    var x = d instanceof Date ? d : new Date();
    return x.getFullYear() + '-' + pad2(x.getMonth() + 1) + '-' + pad2(x.getDate());
  }

  function isDateKey(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    var p = s.split('-').map(Number);
    var dt = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return dt.getUTCFullYear() === p[0] && dt.getUTCMonth() === p[1] - 1 && dt.getUTCDate() === p[2];
  }

  function addDays(key, diff) {
    var p = key.split('-').map(Number);
    var dt = new Date(Date.UTC(p[0], p[1] - 1, p[2] + diff));
    return dt.getUTCFullYear() + '-' + pad2(dt.getUTCMonth() + 1) + '-' + pad2(dt.getUTCDate());
  }

  function normEvent(r) {
    if (r === 'W' || r === 'D' || r === 'L') return r;
    if (r && typeof r === 'object' && Number.isInteger(r.adj) && r.adj !== 0) {
      return { adj: r.adj };
    }
    return null;
  }

  function dayStats(startRate, startStreak, res) {
    var rate = startRate, st = startStreak, best = startStreak;
    var w = 0, d = 0, l = 0, games = 0, last = null;
    var series = [startRate];
    var points = [{ x: 0, y: startRate }];
    var items = [];
    (res || []).forEach(function (raw) {
      var r = normEvent(raw);
      if (!r) return;
      if (r === 'W') {
        w++; games++; st++; best = Math.max(best, st); last = winPt(st);
        rate += last;
        series.push(rate);
        points.push({ x: games, y: rate });
        items.push({ type: 'W', pt: last });
      } else if (r === 'D') {
        d++; games++; st = 0; last = 0;
        rate += last;
        series.push(rate);
        points.push({ x: games, y: rate });
        items.push({ type: 'D', pt: 0 });
      } else if (r === 'L') {
        l++; games++; st = 0; last = -10;
        rate += last;
        series.push(rate);
        points.push({ x: games, y: rate });
        items.push({ type: 'L', pt: -10 });
      } else {
        last = r.adj;
        rate += last;
        series[series.length - 1] = rate;
        points.push({ x: games, y: rate, adj: last });
        items.push({ type: 'A', pt: last });
      }
    });
    return {
      startRate: startRate,
      startStreak: startStreak,
      rate: rate,
      delta: rate - startRate,
      last: last,
      w: w,
      d: d,
      l: l,
      games: games,
      count: items.length,
      best: best,
      streak: st,
      winRate: w + l ? (w / (w + l) * 100).toFixed(2) : '0.00',
      series: series,
      points: points,
      items: items
    };
  }

  function stats(init, res) {
    var s = dayStats(init, 0, res);
    return {
      rate: s.rate,
      last: s.count ? s.last : 0,
      w: s.w,
      d: s.d,
      l: s.l,
      games: s.games,
      best: s.best,
      streak: s.streak,
      winRate: s.winRate,
      series: s.series
    };
  }

  function prune(state, today, keepDays) {
    var keep = keepDays || KEEP_DAYS;
    var cutoff = addDays(today, -(keep - 1));
    var src = state && typeof state === 'object' ? state : {};
    var arch = src.archived && typeof src.archived === 'object' ? src.archived : {};
    var archived = {
      delta: Number.isInteger(arch.delta) ? arch.delta : 0,
      streak: Number.isInteger(arch.streak) && arch.streak >= 0 ? arch.streak : 0
    };
    var days = {};
    var srcDays = src.days && typeof src.days === 'object' ? src.days : {};
    Object.keys(srcDays).filter(isDateKey).sort().forEach(function (k) {
      var raw = srcDays[k];
      if (!Array.isArray(raw)) return;
      var arr = [];
      raw.forEach(function (item) {
        var n = normEvent(item);
        if (n) arr.push(n);
      });
      if (!arr.length) return;
      if (k < cutoff) {
        var ds = dayStats(archived.delta, archived.streak, arr);
        archived.delta = ds.rate;
        archived.streak = ds.streak;
      } else {
        days[k] = arr;
      }
    });
    return {
      v: 2,
      init: Number.isInteger(src.init) ? src.init : null,
      archived: archived,
      days: days
    };
  }

  function timeline(state, today, keepDays) {
    var keep = keepDays || KEEP_DAYS;
    var p = prune(state, today, keep);
    var curRate = (p.init !== null ? p.init : 0) + p.archived.delta;
    var curStreak = p.archived.streak;
    var windowDates = [];
    var byDate = {};
    for (var i = keep - 1; i >= 0; i--) {
      var d = addDays(today, -i);
      windowDates.push(d);
      var ds = dayStats(curRate, curStreak, p.days[d] || []);
      ds.date = d;
      byDate[d] = ds;
      curRate = ds.rate;
      curStreak = ds.streak;
    }
    return {
      today: today,
      windowDates: windowDates,
      byDate: byDate,
      latest: byDate[today]
    };
  }

  var api = {
    KEEP_DAYS: KEEP_DAYS,
    winPt: winPt,
    dateKey: dateKey,
    isDateKey: isDateKey,
    addDays: addDays,
    dayStats: dayStats,
    stats: stats,
    prune: prune,
    timeline: timeline
  };
  if (typeof module !== 'undefined') module.exports = api; else g.Logic = api;
})(this);