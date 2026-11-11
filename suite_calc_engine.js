/* ═══════════════ FINANCIAL CALCULATOR — engine (pure functions, no UI) ═══════════════ */
const FINCALC = (() => {
  const isNum = x => typeof x === "number" && isFinite(x);
  /* effective rate per payment period from a nominal annual percent, P/Y payments and C/Y compoundings a year */
  const ratePer = (iy, py, cy) => Math.pow(1 + iy / 100 / cy, cy / py) - 1;
  const annuity = (i, n, b) => i === 0 ? n : (1 + i * b) * (Math.pow(1 + i, n) - 1) / i;
  /* PV*(1+i)^N + PMT*annuity + FV = 0 */
  function tvm(o, solve) {
    const py = o.py || 1, cy = o.cy || py, b = o.bgn ? 1 : 0;
    const f = (v) => {
      const N = solve === "n" ? v : o.n, I = solve === "iy" ? v : o.iy, PV = solve === "pv" ? v : o.pv, PMT = solve === "pmt" ? v : o.pmt, FV = solve === "fv" ? v : o.fv;
      const i = ratePer(I, py, cy);
      return PV * Math.pow(1 + i, N) + PMT * annuity(i, N, b) + FV;
    };
    const i = ratePer(o.iy, py, cy), g = Math.pow(1 + i, o.n), a = annuity(i, o.n, b);
    switch (solve) {
      case "fv": return -(o.pv * g + o.pmt * a);
      case "pv": return -(o.fv + o.pmt * a) / g;
      case "pmt": return a === 0 ? NaN : -(o.pv * g + o.fv) / a;
      case "n": {
        if (i === 0) return o.pmt === 0 ? NaN : -(o.pv + o.fv) / o.pmt;
        const k = o.pmt * (1 + i * b) / i, num = k - o.fv, den = k + o.pv;
        if (num / den <= 0) return NaN;
        return Math.log(num / den) / Math.log(1 + i);
      }
      case "iy": {
        let lo = -99, hi = 1000, flo = f(lo), fhi = f(hi);
        if (!isNum(flo) || !isNum(fhi) || flo * fhi > 0) {           // scan for a sign change
          let prev = null; for (let x = -50; x <= 500; x += 0.5) { const y = f(x); if (isNum(y) && prev && prev.y * y <= 0) { lo = prev.x; hi = x; flo = prev.y; fhi = y; break; } prev = { x, y }; }
          if (!(flo * fhi <= 0)) return NaN; }
        for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2, fm = f(m); if (flo * fm <= 0) { hi = m; fhi = fm; } else { lo = m; flo = fm; } }
        return (lo + hi) / 2;
      }
    }
    return NaN;
  }
  /* cash flows: flows = [{amt, count}] after CF0 */
  const expand = (cf0, flows) => { const a = [cf0]; for (const f of flows) for (let k = 0; k < Math.max(1, Math.round(f.count || 1)); k++) a.push(f.amt); return a; };
  const npv = (r, a) => a.reduce((s, c, t) => s + c / Math.pow(1 + r / 100, t), 0);
  function irr(a) {
    const f = r => npv(r, a); let lo = -99.9, hi = 1000, flo = f(lo), fhi = f(hi);
    if (!(flo * fhi <= 0)) { let prev = null, found = false; for (let x = -90; x <= 1000; x += 1) { const y = f(x); if (prev && prev.y * y <= 0) { lo = prev.x; hi = x; flo = prev.y; fhi = y; found = true; break; } prev = { x, y }; } if (!found) return NaN; }
    for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2, fm = f(m); if (flo * fm <= 0) { hi = m; fhi = fm; } else { lo = m; flo = fm; } }
    return (lo + hi) / 2;
  }
  const nfv = (r, a) => npv(r, a) * Math.pow(1 + r / 100, a.length - 1);
  function mirr(a, fin, rein) { const n = a.length - 1; let pos = 0, neg = 0; a.forEach((c, t) => { if (c > 0) pos += c * Math.pow(1 + rein / 100, n - t); else neg += c / Math.pow(1 + fin / 100, t); }); return neg === 0 || pos === 0 ? NaN : (Math.pow(pos / -neg, 1 / n) - 1) * 100; }
  function payback(a, r) { let cum = 0, cumD = 0, pb = NaN, dpb = NaN;
    for (let t = 0; t < a.length; t++) { const pc = cum, pd = cumD; cum += a[t]; cumD += a[t] / (r == null ? 1 : Math.pow(1 + r / 100, t));
      if (isNaN(pb) && t > 0 && pc < 0 && cum >= 0) pb = t - 1 + (-pc) / a[t];
      if (isNaN(dpb) && r != null && t > 0 && pd < 0 && cumD >= 0) dpb = t - 1 + (-pd) / (a[t] / Math.pow(1 + r / 100, t)); }
    return { pb, dpb }; }
  /* amortisation table from a loan: pv, annual rate, payments per year, number of payments, pmt (positive repayment) */
  function amort(pv, iy, py, n, pmt, bgn) { const i = iy / 100 / py, rows = []; let bal = pv; const b = bgn ? 1 : 0;
    for (let k = 1; k <= n; k++) { const int = (b && k === 1) ? 0 : bal * i; const pr = pmt - int; bal -= pr; rows.push({ k, pmt, interest: int, principal: pr, balance: Math.abs(bal) < 1e-6 ? 0 : bal }); }
    return rows; }
  /* bond: face 100 basis, coupon % a year, freq a year, years to maturity (multiple of 1/freq), yield % a year */
  function bondPrice(cpn, y, years, freq, red) { const n = Math.round(years * freq), c = cpn / freq, r = y / 100 / freq; let p = 0;
    for (let k = 1; k <= n; k++) p += c / Math.pow(1 + r, k); return p + (red == null ? 100 : red) / Math.pow(1 + r, n); }
  function bondYield(cpn, price, years, freq, red) { let lo = -0.9, hi = 5; const f = y => bondPrice(cpn, y * 100, years, freq, red) - price; let flo = f(lo);
    for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2, fm = f(m); if (flo * fm <= 0) hi = m; else { lo = m; flo = fm; } } return (lo + hi) / 2 * 100; }
  function bondDuration(cpn, y, years, freq, red) { const n = Math.round(years * freq), c = cpn / freq, r = y / 100 / freq, R = red == null ? 100 : red; let pv = 0, w = 0;
    for (let k = 1; k <= n; k++) { const cf = c + (k === n ? R : 0), d = cf / Math.pow(1 + r, k); pv += d; w += d * k / freq; }
    return { price: pv, macaulay: w / pv, modified: w / pv / (1 + r) }; }
  /* depreciation tables */
  function deprec(method, cost, salvage, life, dbRate) { const rows = []; let bk = cost;
    const base = cost - salvage;
    for (let y = 1; y <= life; y++) { let d;
      if (method === "sl") d = base / life;
      else if (method === "syd") d = base * (life - y + 1) / (life * (life + 1) / 2);
      else { const rate = (dbRate || 200) / 100 / life; d = Math.min(bk * rate, Math.max(0, bk - salvage)); }
      bk -= d; rows.push({ y, dep: d, remaining: bk, accumulated: cost - bk }); }
    return rows; }
  /* break-even */
  const breakeven = (fixed, price, vc, target) => price - vc <= 0 ? NaN : (fixed + (target || 0)) / (price - vc);
  /* nominal <-> effective */
  const effFromNom = (nom, m) => (Math.pow(1 + nom / 100 / m, m) - 1) * 100;
  const nomFromEff = (eff, m) => m * (Math.pow(1 + eff / 100, 1 / m) - 1) * 100;
  /* statistics: one- and two-variable */
  function stats(xs, ys) { const n = xs.length; if (!n) return null; const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
    const mx = mean(xs), sx = Math.sqrt(xs.reduce((s, v) => s + (v - mx) ** 2, 0) / Math.max(1, n - 1)), sxp = Math.sqrt(xs.reduce((s, v) => s + (v - mx) ** 2, 0) / n);
    const o = { n, mean: mx, sd: sx, sdPop: sxp, sum: xs.reduce((s, v) => s + v, 0), min: Math.min(...xs), max: Math.max(...xs) };
    if (ys && ys.length === n && n > 1) { const my = mean(ys); let sxy = 0, sxx = 0, syy = 0; for (let k = 0; k < n; k++) { sxy += (xs[k] - mx) * (ys[k] - my); sxx += (xs[k] - mx) ** 2; syy += (ys[k] - my) ** 2; }
      o.meanY = my; o.b = sxx ? sxy / sxx : NaN; o.a = my - o.b * mx; o.r = sxx && syy ? sxy / Math.sqrt(sxx * syy) : NaN; }
    return o; }
  /* dates: actual days and 30/360 (US) */
  function days(d1, d2) { const a = Date.UTC(...d1.split("-").map((v, k) => k === 1 ? v - 1 : +v)), b = Date.UTC(...d2.split("-").map((v, k) => k === 1 ? v - 1 : +v));
    const [y1, m1, dd1] = d1.split("-").map(Number), [y2, m2, dd2] = d2.split("-").map(Number); let D1 = dd1, D2 = dd2; if (D1 === 31) D1 = 30; if (D2 === 31 && D1 === 30) D2 = 30;
    return { actual: Math.round((b - a) / 864e5), d360: (y2 - y1) * 360 + (m2 - m1) * 30 + (D2 - D1) }; }
  return { ratePer, tvm, expand, npv, irr, nfv, mirr, payback, amort, bondPrice, bondYield, bondDuration, deprec, breakeven, effFromNom, nomFromEff, stats, days };
})();
if (typeof module !== "undefined" && module.exports) module.exports = FINCALC;
