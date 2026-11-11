/* ═══════════════ FINANCIAL CALCULATOR — workspace ═══════════════ */
const fnF = (v, d = 2) => v == null || !isFinite(v) ? "—" : (Math.abs(v) < 1e-9 ? 0 : v).toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });
const fnN = (s, dflt = 0) => { const x = parseFloat(String(s).replace(/,/g, "")); return isFinite(x) ? x : dflt; };
function FcGrid({ children, min = 150 }) { return <div style={{ display: "grid", gridTemplateColumns: `repeat(auto-fit,minmax(min(100%,${min}px),1fr))`, gap: 12 }}>{children}</div>; }
function FcOut({ label, value, sub, strong }) {
  const T = useT();
  return <div style={{ background: strong ? T.primaryTint : T.surfaceSunk, borderRadius: 12, padding: "12px 14px" }}>
    <div style={{ fontSize: 11, color: strong ? T.primaryDark : T.textMute, fontWeight: 600 }}>{label}</div>
    <div style={{ fontSize: 20, fontFamily: MONO, fontWeight: 600, color: strong ? T.primaryDark : T.text, marginTop: 4 }}>{value}</div>
    {sub && <div style={{ fontSize: 11.5, color: T.textSec, marginTop: 3 }}>{sub}</div>}
  </div>;
}

function FcTvm() {
  const T = useT();
  const [v, setV] = useState({ n: "10", iy: "8", pv: "-1000", pmt: "0", fv: "", py: "1", cy: "1" });
  const [bgn, setBgn] = useState(false), [msg, setMsg] = useState("Enter four values, then press Solve on the fifth.");
  const set = (k, x) => setV(o => ({ ...o, [k]: x }));
  const solve = k => {
    const o = { n: fnN(v.n), iy: fnN(v.iy), pv: fnN(v.pv), pmt: fnN(v.pmt), fv: fnN(v.fv), py: Math.max(1, fnN(v.py, 1)), cy: Math.max(1, fnN(v.cy, 1)), bgn };
    const r = FINCALC.tvm(o, k);
    if (!isFinite(r)) { setMsg("No solution for these inputs. Check the signs: money paid out is negative, money received is positive."); return; }
    set(k, String(Math.round(r * 1e6) / 1e6)); setMsg(`Solved ${k === "iy" ? "I/Y" : k.toUpperCase()}.`);
  };
  const rows = [["n", "N · number of periods"], ["iy", "I/Y · annual rate %"], ["pv", "PV · present value"], ["pmt", "PMT · payment each period"], ["fv", "FV · future value"]];
  return <Card>
    <Title sub="The five time-value variables. Cash paid out is negative, cash received is positive. P/Y is payments a year; C/Y is compoundings a year.">Time value of money</Title>
    <div style={{ display: "grid", gap: 10, maxWidth: 520 }}>
      {rows.map(([k, l]) => <div key={k} style={{ display: "grid", gridTemplateColumns: "1fr 150px auto", gap: 10, alignItems: "center" }}>
        <div style={{ fontSize: 12.5, color: T.textSec }}>{l}</div><NI v={v[k]} onChange={x => set(k, x)} /><Btn size="sm" variant="tonal" onClick={() => solve(k)}>Solve</Btn></div>)}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 150px 150px", gap: 10, alignItems: "center" }}>
        <div style={{ fontSize: 12.5, color: T.textSec }}>P/Y · C/Y</div><NI v={v.py} onChange={x => { set("py", x); set("cy", x); }} /><NI v={v.cy} onChange={x => set("cy", x)} /></div>
      <div><Segment options={[[false, "End of period"], [true, "Start of period"]]} value={bgn} onChange={setBgn} /></div>
    </div>
    <div style={{ fontSize: 12.5, color: T.textSec, marginTop: 14 }}>{msg}</div>
  </Card>;
}

function FcCash() {
  const T = useT();
  const [cf0, setCf0] = useState("-100000");
  const [fl, setFl] = useState([{ a: "30000", c: "5" }]);
  const [rate, setRate] = useState("10"), [fin, setFin] = useState("8"), [rein, setRein] = useState("10");
  const flows = fl.map(f => ({ amt: fnN(f.a), count: Math.max(1, Math.round(fnN(f.c, 1))) }));
  const a = FINCALC.expand(fnN(cf0), flows), r = fnN(rate);
  const irr = FINCALC.irr(a), pb = FINCALC.payback(a, r);
  const upd = (i, k, x) => setFl(l => l.map((f, j) => j === i ? { ...f, [k]: x } : f));
  return <Card>
    <Title sub="An initial outlay, then groups of cash flows. Gives net present value, internal rate of return, modified IRR and payback.">Cash flows: NPV, IRR and payback</Title>
    <FcGrid min={170}><Field label="Initial cash flow (CF0)"><NI v={cf0} onChange={setCf0} /></Field><Field label="Discount rate % (I)"><NI v={rate} onChange={setRate} /></Field>
      <Field label="MIRR finance rate %"><NI v={fin} onChange={setFin} /></Field><Field label="MIRR reinvestment rate %"><NI v={rein} onChange={setRein} /></Field></FcGrid>
    <div style={{ marginTop: 16, display: "grid", gap: 8, maxWidth: 420 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 90px auto", gap: 10, fontSize: 11, fontWeight: 600, color: T.textMute }}><span>Cash flow</span><span>Times</span><span /></div>
      {fl.map((f, i) => <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 90px auto", gap: 10, alignItems: "center" }}>
        <NI v={f.a} onChange={x => upd(i, "a", x)} /><NI v={f.c} onChange={x => upd(i, "c", x)} />
        <Btn size="sm" variant="ghost" onClick={() => setFl(l => l.length > 1 ? l.filter((_, j) => j !== i) : l)}>Remove</Btn></div>)}
      <div><Btn size="sm" variant="outline" onClick={() => setFl(l => [...l, { a: "0", c: "1" }])}>Add cash flow</Btn></div>
    </div>
    <div style={{ marginTop: 18 }}><FcGrid min={170}>
      <FcOut strong label="NPV" value={fnF(FINCALC.npv(r, a))} sub={`at ${fnF(r)}% over ${a.length - 1} periods`} />
      <FcOut label="IRR" value={isFinite(irr) ? fnF(irr) + "%" : "—"} sub={isFinite(irr) ? (irr > r ? "above the discount rate: accept" : "below the discount rate: reject") : "needs a sign change in the flows"} />
      <FcOut label="Modified IRR" value={isFinite(FINCALC.mirr(a, fnN(fin), fnN(rein))) ? fnF(FINCALC.mirr(a, fnN(fin), fnN(rein))) + "%" : "—"} />
      <FcOut label="NFV" value={fnF(FINCALC.nfv(r, a))} />
      <FcOut label="Payback" value={isFinite(pb.pb) ? fnF(pb.pb) + " periods" : "not recovered"} />
      <FcOut label="Discounted payback" value={isFinite(pb.dpb) ? fnF(pb.dpb) + " periods" : "not recovered"} />
    </FcGrid></div>
  </Card>;
}

function FcAmort() {
  const T = useT();
  const [v, setV] = useState({ pv: "5000000", iy: "9", yrs: "20", py: "12" });
  const [from, setFrom] = useState("1"), [to, setTo] = useState("12");
  const set = (k, x) => setV(o => ({ ...o, [k]: x }));
  const py = Math.max(1, fnN(v.py, 12)), n = Math.round(fnN(v.yrs) * py), pv = fnN(v.pv);
  const pmt = n > 0 ? -FINCALC.tvm({ n, iy: fnN(v.iy), pv, pmt: 0, fv: 0, py, cy: py }, "pmt") : NaN;
  const rows = isFinite(pmt) ? FINCALC.amort(pv, fnN(v.iy), py, n, pmt, false) : [];
  const f = Math.max(1, fnN(from, 1)), t = Math.min(n, Math.max(f, fnN(to, 12))), seg = rows.slice(f - 1, t);
  const sum = k => seg.reduce((s, r) => s + r[k], 0);
  return <Card>
    <Title sub="A loan repaid in equal instalments: the instalment, the interest and principal inside it, and the balance left after any period.">Loan schedule</Title>
    <FcGrid min={150}><Field label="Loan amount"><NI v={v.pv} onChange={x => set("pv", x)} /></Field><Field label="Annual rate %"><NI v={v.iy} onChange={x => set("iy", x)} /></Field>
      <Field label="Years"><NI v={v.yrs} onChange={x => set("yrs", x)} /></Field><Field label="Payments a year"><NI v={v.py} onChange={x => set("py", x)} /></Field></FcGrid>
    <div style={{ marginTop: 16 }}><FcGrid min={170}>
      <FcOut strong label="Instalment" value={fnF(pmt)} sub={`${n} payments`} /><FcOut label="Total interest" value={fnF(rows.reduce((s, r) => s + r.interest, 0))} />
      <FcOut label="Total paid" value={fnF(pmt * n)} /></FcGrid></div>
    <div style={{ marginTop: 16, display: "flex", gap: 10, alignItems: "end", flexWrap: "wrap" }}>
      <Field label="From payment"><NI v={from} onChange={setFrom} width={90} /></Field><Field label="To payment"><NI v={to} onChange={setTo} width={90} /></Field>
      <div style={{ fontSize: 12.5, color: T.textSec, paddingBottom: 10 }}>Principal {fnF(sum("principal"))} · interest {fnF(sum("interest"))} · balance after {fnF(seg.length ? seg[seg.length - 1].balance : NaN)}</div></div>
    <Scroll min={480}><table style={{ width: "100%", borderCollapse: "collapse", marginTop: 12 }}>
      <thead><tr>{["#", "Payment", "Interest", "Principal", "Balance"].map(h => <th key={h} style={thS(T)}>{h}</th>)}</tr></thead>
      <tbody>{seg.slice(0, 60).map(r => <tr key={r.k}><td style={tdS(T)}>{r.k}</td><td style={tdS(T)}>{fnF(r.pmt)}</td><td style={tdS(T)}>{fnF(r.interest)}</td><td style={tdS(T)}>{fnF(r.principal)}</td><td style={tdS(T)}>{fnF(r.balance)}</td></tr>)}</tbody></table></Scroll>
  </Card>;
}

function FcBond() {
  const [v, setV] = useState({ cpn: "7.5", yld: "7", yrs: "10", fq: "2", red: "100", price: "" });
  const set = (k, x) => setV(o => ({ ...o, [k]: x }));
  const cpn = fnN(v.cpn), yrs = fnN(v.yrs), fq = Math.max(1, fnN(v.fq, 2)), red = fnN(v.red, 100);
  const d = FINCALC.bondDuration(cpn, fnN(v.yld), yrs, fq, red);
  const y2 = v.price !== "" ? FINCALC.bondYield(cpn, fnN(v.price), yrs, fq, red) : NaN;
  return <Card>
    <Title sub="Price from yield, yield from price, and how sensitive the price is to rates. Prices are per 100 of face value.">Bonds</Title>
    <FcGrid min={150}><Field label="Coupon % a year"><NI v={v.cpn} onChange={x => set("cpn", x)} /></Field><Field label="Yield to maturity %"><NI v={v.yld} onChange={x => set("yld", x)} /></Field>
      <Field label="Years to maturity"><NI v={v.yrs} onChange={x => set("yrs", x)} /></Field><Field label="Coupons a year"><NI v={v.fq} onChange={x => set("fq", x)} /></Field>
      <Field label="Redemption value"><NI v={v.red} onChange={x => set("red", x)} /></Field><Field label="Or enter a price to find the yield"><NI v={v.price} onChange={x => set("price", x)} placeholder="e.g. 96.5" /></Field></FcGrid>
    <div style={{ marginTop: 16 }}><FcGrid min={170}><FcOut strong label="Price per 100" value={fnF(d.price, 4)} /><FcOut label="Macaulay duration" value={fnF(d.macaulay, 3) + " yrs"} />
      <FcOut label="Modified duration" value={fnF(d.modified, 3)} sub={`price moves about ${fnF(d.modified, 2)}% per 1 point of yield`} />
      {isFinite(y2) && <FcOut strong label="Yield at that price" value={fnF(y2, 3) + "%"} />}</FcGrid></div>
  </Card>;
}

function FcDep() {
  const T = useT();
  const [v, setV] = useState({ cost: "1000000", salv: "100000", life: "5", db: "200" }), [m, setM] = useState("sl");
  const set = (k, x) => setV(o => ({ ...o, [k]: x }));
  const rows = FINCALC.deprec(m, fnN(v.cost), fnN(v.salv), Math.max(1, Math.round(fnN(v.life, 5))), fnN(v.db, 200));
  return <Card>
    <Title sub="Spread an asset's cost over its life by straight line, sum-of-the-years' digits or declining balance.">Depreciation</Title>
    <FcGrid min={150}><Field label="Cost"><NI v={v.cost} onChange={x => set("cost", x)} /></Field><Field label="Salvage value"><NI v={v.salv} onChange={x => set("salv", x)} /></Field>
      <Field label="Life (years)"><NI v={v.life} onChange={x => set("life", x)} /></Field>{m === "db" && <Field label="Declining balance %"><NI v={v.db} onChange={x => set("db", x)} /></Field>}</FcGrid>
    <div style={{ marginTop: 14 }}><Segment options={[["sl", "Straight line"], ["syd", "Sum-of-years"], ["db", "Declining balance"]]} value={m} onChange={setM} /></div>
    <Scroll min={420}><table style={{ width: "100%", borderCollapse: "collapse", marginTop: 12 }}>
      <thead><tr>{["Year", "Depreciation", "Accumulated", "Book value"].map(h => <th key={h} style={thS(T)}>{h}</th>)}</tr></thead>
      <tbody>{rows.map(r => <tr key={r.y}><td style={tdS(T)}>{r.y}</td><td style={tdS(T)}>{fnF(r.dep)}</td><td style={tdS(T)}>{fnF(r.accumulated)}</td><td style={tdS(T)}>{fnF(r.remaining)}</td></tr>)}</tbody></table></Scroll>
  </Card>;
}

function FcBiz() {
  const [b, setB] = useState({ fixed: "500000", price: "250", vc: "150", target: "0" });
  const [r, setR] = useState({ nom: "12", m: "12", eff: "" }), [p, setP] = useState({ old: "100", nw: "125" });
  const [d, setD] = useState({ a: "2026-04-01", b: "2026-11-11" });
  const sb = (k, x) => setB(o => ({ ...o, [k]: x })), sr = (k, x) => setR(o => ({ ...o, [k]: x })), sp = (k, x) => setP(o => ({ ...o, [k]: x })), sd = (k, x) => setD(o => ({ ...o, [k]: x }));
  const be = FINCALC.breakeven(fnN(b.fixed), fnN(b.price), fnN(b.vc), fnN(b.target));
  const dd = /^\d{4}-\d{2}-\d{2}$/.test(d.a) && /^\d{4}-\d{2}-\d{2}$/.test(d.b) ? FINCALC.days(d.a, d.b) : null;
  const o = fnN(p.old), n = fnN(p.nw);
  return <>
    <Card><Title sub="Units to sell so that contribution covers fixed costs plus any profit you want.">Break-even</Title>
      <FcGrid min={150}><Field label="Fixed costs"><NI v={b.fixed} onChange={x => sb("fixed", x)} /></Field><Field label="Price per unit"><NI v={b.price} onChange={x => sb("price", x)} /></Field>
        <Field label="Variable cost per unit"><NI v={b.vc} onChange={x => sb("vc", x)} /></Field><Field label="Target profit"><NI v={b.target} onChange={x => sb("target", x)} /></Field></FcGrid>
      <div style={{ marginTop: 14 }}><FcGrid min={170}><FcOut strong label="Units needed" value={isFinite(be) ? fnF(Math.ceil(be), 0) : "—"} /><FcOut label="Contribution margin" value={fnF(fnN(b.price) - fnN(b.vc))} sub={fnN(b.price) ? fnF((fnN(b.price) - fnN(b.vc)) / fnN(b.price) * 100) + "% of price" : ""} />
        <FcOut label="Revenue at break-even" value={isFinite(be) ? fnF(be * fnN(b.price), 0) : "—"} /></FcGrid></div></Card>
    <Card><Title sub="Nominal and effective annual rates, and percentage change.">Rates and percentages</Title>
      <FcGrid min={150}><Field label="Nominal rate %"><NI v={r.nom} onChange={x => sr("nom", x)} /></Field><Field label="Compoundings a year"><NI v={r.m} onChange={x => sr("m", x)} /></Field>
        <Field label="Old value"><NI v={p.old} onChange={x => sp("old", x)} /></Field><Field label="New value"><NI v={p.nw} onChange={x => sp("nw", x)} /></Field></FcGrid>
      <div style={{ marginTop: 14 }}><FcGrid min={170}><FcOut label="Effective annual rate" value={fnF(FINCALC.effFromNom(fnN(r.nom), Math.max(1, fnN(r.m, 1))), 4) + "%"} />
        <FcOut label="Percent change" value={o ? fnF((n - o) / Math.abs(o) * 100) + "%" : "—"} /><FcOut label="Absolute change" value={fnF(n - o)} /></FcGrid></div></Card>
    <Card><Title sub="Days between two dates (YYYY-MM-DD): actual calendar days and the 30/360 count bonds use.">Dates</Title>
      <FcGrid min={170}><Field label="From"><NI v={d.a} onChange={x => sd("a", x)} /></Field><Field label="To"><NI v={d.b} onChange={x => sd("b", x)} /></Field>
        <FcOut label="Actual days" value={dd ? fnF(dd.actual, 0) : "—"} /><FcOut label="30/360 days" value={dd ? fnF(dd.d360, 0) : "—"} /></FcGrid></Card>
  </>;
}

function FcStats() {
  const [txt, setTxt] = useState("1, 2\n2, 4.1\n3, 5.9\n4, 8.2\n5, 9.8");
  const pts = txt.split(/\n/).map(l => l.split(/[,\s;]+/).filter(Boolean).map(Number)).filter(r => r.length && r.every(isFinite));
  const two = pts.length && pts.every(r => r.length >= 2), xs = pts.map(r => r[0]), ys = two ? pts.map(r => r[1]) : null, s = FINCALC.stats(xs, ys);
  const [px, setPx] = useState("6");
  return <Card>
    <Title sub="One value a line for averages and spread, or two values a line (x, y) for a straight-line fit and correlation.">Statistics and regression</Title>
    <textarea value={txt} onChange={e => setTxt(e.target.value)} rows={7} style={{ width: "100%", maxWidth: 360, fontFamily: MONO, fontSize: 13, padding: 10, borderRadius: 8, border: "1px solid #8884", boxSizing: "border-box" }} />
    {s && <div style={{ marginTop: 14 }}><FcGrid min={150}><FcOut label="Count" value={s.n} /><FcOut strong label="Mean" value={fnF(s.mean, 4)} /><FcOut label="Sample SD" value={fnF(s.sd, 4)} /><FcOut label="Population SD" value={fnF(s.sdPop, 4)} />
      <FcOut label="Sum" value={fnF(s.sum, 4)} />{s.b != null && <><FcOut strong label="Slope (b)" value={fnF(s.b, 4)} /><FcOut label="Intercept (a)" value={fnF(s.a, 4)} /><FcOut label="Correlation (r)" value={fnF(s.r, 4)} /></>}</FcGrid>
      {s.b != null && <div style={{ marginTop: 12, display: "flex", gap: 10, alignItems: "end" }}><Field label="Forecast y for x ="><NI v={px} onChange={setPx} width={100} /></Field><div style={{ paddingBottom: 9, fontFamily: MONO, fontSize: 14 }}>{fnF(s.a + s.b * fnN(px), 4)}</div></div>}</div>}
  </Card>;
}

function CalcModule() {
  const [tab, setTab] = useState("tvm");
  const T = useT();
  return <>
    <Card>
      <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: -.2, color: T.text }}>Financial calculator</div>
      <div style={{ fontSize: 12.5, color: T.textSec, marginTop: 6, lineHeight: 1.6, maxWidth: 640 }}>Time value of money, cash-flow analysis, loan schedules, bonds, depreciation, break-even and statistics. Nothing here is stored or sent anywhere.</div>
      <div style={{ marginTop: 14, overflowX: "auto" }}><Segment options={[["tvm", "Time value"], ["cash", "NPV · IRR"], ["amort", "Loan schedule"], ["bond", "Bonds"], ["dep", "Depreciation"], ["biz", "Break-even · rates"], ["stat", "Statistics"]]} value={tab} onChange={setTab} /></div>
    </Card>
    {tab === "tvm" && <FcTvm />}{tab === "cash" && <FcCash />}{tab === "amort" && <FcAmort />}{tab === "bond" && <FcBond />}{tab === "dep" && <FcDep />}{tab === "biz" && <FcBiz />}{tab === "stat" && <FcStats />}
  </>;
}
