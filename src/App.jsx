import { useState, useEffect, useCallback } from "react";

const ACCENTS = {
  "UOB Preferred Visa": "#3B82F6",
  "DBS Woman's World": "#EF4444",
  "Maybank XL Cashback": "#22C55E",
  "Maybank XL": "#22C55E",
  "UOB Evol": "#60A5FA",
  "Citibank Cashback+": "#F97316",
};
const CAT_ICONS = {
  Dining: "🍜", Transport: "🚇", Travel: "✈️", Shopping: "🛍️", Groceries: "🛒", Entertainment: "🎬",
  "Subscriptions & Memberships": "📱", "Insurance/Investments": "🛡️", Other: "💳", Uncategorised: "❓",
};

const fmt = (n) => "$" + (Number(n) || 0).toLocaleString("en-SG", { maximumFractionDigits: 0 });
const fmt2 = (n) => "$" + (Number(n) || 0).toLocaleString("en-SG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const shortDate = (s) => (s ? new Date(s + "T00:00:00").toLocaleDateString("en-SG", { day: "numeric", month: "short" }) : "");
const dueColor = (d) => (d < 0 ? "#EF4444" : d <= 3 ? "#EF4444" : d <= 7 ? "#F97316" : "#888");
const dueText = (d) => (d < 0 ? `${-d}d overdue` : d === 0 ? "due today" : `due in ${d}d`);

const box = { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 18, padding: 16 };
const row = { display: "flex", justifyContent: "space-between", alignItems: "center" };
const tiny = { fontSize: 11, color: "#666" };

function Bar({ pct, color }) {
  return (
    <div style={{ height: 6, background: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden" }}>
      <div style={{ height: "100%", width: `${Math.min(100, Math.max(0, pct))}%`, background: color, borderRadius: 99, transition: "width .5s" }} />
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("cards");
  const [view, setView] = useState("full");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/proxy?action=status");
      const json = await res.json();
      if (json.error) throw new Error(json.error);
      setData(json);
      setError("");
    } catch (e) {
      setError(e.message || "Could not load");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [load]);

  const togglePaid = async (bill) => {
    const nowPaid = !bill.paid;
    // update the screen straight away, then tell the sheet
    setData((d) => d && { ...d, bills: d.bills.map((b) => (b.id === bill.id ? { ...b, paid: nowPaid, paidOn: nowPaid ? d.today : "" } : b)) });
    try {
      const res = await fetch(`/api/proxy?action=markpaid&id=${encodeURIComponent(bill.id)}&paid=${nowPaid ? 1 : 0}`);
      const json = await res.json();
      if (json.error) throw new Error(json.error);
    } catch (e) {
      setError("Could not save the tick: " + e.message);
    }
    load();
  };

  const cards = data?.cards || [];
  const bills = data?.bills || [];
  const urgent = bills.filter((b) => !b.paid && b.daysToDue <= 7);
  const cats = Object.entries(data?.categories || {})
    .map(([name, v]) => ({ name, value: v[view] }))
    .filter((c) => c.value > 0)
    .sort((a, b) => b.value - a.value);
  const guide = data?.guide || [];
  const guideRows = guide.filter((g) => g.kind !== "note");
  const guideNotes = guide.filter((g) => g.kind === "note");
  const accentFor = (name) => {
    const k = Object.keys(ACCENTS).find((n) => name && name.indexOf(n) === 0);
    return k ? ACCENTS[k] : name && name.indexOf("Maybank") === 0 ? "#22C55E" : name && name.indexOf("No card") === 0 ? "#888" : "#A78BFA";
  };
  const catTotal = cats.reduce((s, c) => s + c.value, 0);

  return (
    <div style={{ minHeight: "100vh", background: "#080810", color: "#F0F0F0", fontFamily: "'DM Sans','SF Pro Display',-apple-system,sans-serif" }}>
      <div style={{ maxWidth: 460, margin: "0 auto", padding: "20px 14px 60px" }}>
        <div style={{ ...row, marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: 11, letterSpacing: "0.15em", color: "#555", textTransform: "uppercase" }}>Spend, rewards & bills</div>
            <div style={{ fontSize: 22, fontWeight: 700 }}>
              {data ? new Date(data.today + "T00:00:00").toLocaleDateString("en-SG", { day: "numeric", month: "long", year: "numeric" }) : "Loading…"}
            </div>
          </div>
          <button onClick={load} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "7px 13px", color: "#aaa", fontSize: 12 }}>
            {loading ? "⟳" : "↻"} Sync
          </button>
        </div>

        {error && <div style={{ ...box, borderColor: "rgba(239,68,68,0.4)", color: "#F87171", fontSize: 13, marginBottom: 12 }}>{error}</div>}

        {urgent.length > 0 && (
          <div style={{ ...box, borderColor: "rgba(239,68,68,0.35)", marginBottom: 12 }}>
            <div style={{ fontSize: 12, color: "#F87171", marginBottom: 6 }}>💳 Bills to pay</div>
            {urgent.map((b) => (
              <div key={b.id} style={{ ...row, fontSize: 13, marginBottom: 2 }}>
                <span>{b.card}</span>
                <span style={{ color: dueColor(b.daysToDue) }}>{shortDate(b.dueDate)} · {dueText(b.daysToDue)}</span>
              </div>
            ))}
          </div>
        )}

        {data && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
            <div style={box}><div style={tiny}>THIS MONTH (CARD)</div><div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>{fmt(data.totals.full)}</div></div>
            <div style={box}><div style={tiny}>THIS MONTH (MY SHARE)</div><div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>{fmt(data.totals.share)}</div></div>
          </div>
        )}

        {data?.uncategorised > 0 && (
          <div style={{ ...box, borderColor: "rgba(249,115,22,0.35)", fontSize: 13, color: "#FDBA74", marginBottom: 12 }}>
            ❓ {data.uncategorised} spend{data.uncategorised > 1 ? "s" : ""} still need a category
          </div>
        )}

        <div style={{ display: "flex", gap: 3, marginBottom: 16, background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: 3 }}>
          {[["cards", "Cards"], ["guide", "Guide"], ["bills", "Bills"], ["spending", "Spending"], ["recent", "Recent"]].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} style={{ flex: 1, padding: "8px 0", borderRadius: 9, fontSize: 13, fontWeight: 500, border: "none", background: tab === id ? "rgba(255,255,255,0.1)" : "transparent", color: tab === id ? "#fff" : "#666" }}>{label}</button>
          ))}
        </div>

        {tab === "cards" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {cards.map((c) => {
              const accent = ACCENTS[c.name] || "#888";
              const nb = c.nextBill;
              return (
                <div key={c.name} style={{ ...box, position: "relative", overflow: "hidden", opacity: c.winddown ? 0.85 : 1 }}>
                  <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: accent }} />
                  <div style={{ ...row, marginBottom: c.winddown ? 6 : 10 }}>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 600 }}>{c.name}</div>
                      <div style={tiny}>
                        {c.winddown
                          ? "Winding down · no new spend"
                          : `${c.cycleType === "calendar" ? "This month" : shortDate(c.cycleStart) + " → " + shortDate(c.cycleEnd)} · ${c.daysLeft}d left${c.phaseOut ? " · phasing out" : ""}`}
                      </div>
                    </div>
                    {!c.winddown && (
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 20, fontWeight: 700, color: "#22C55E" }}>
                          {c.rewardUnit === "miles" ? Math.round(c.reward).toLocaleString() : fmt2(c.reward)}
                        </div>
                        <div style={tiny}>{c.rewardUnit === "miles" ? "miles" : "cashback"}</div>
                      </div>
                    )}
                  </div>

                  {!c.winddown && (
                    <div style={{ ...row, marginBottom: 10, fontSize: 13 }}>
                      <span style={{ color: "#777" }}>{c.cycleType === "calendar" ? "Spend this month" : "Spend this cycle"}</span>
                      <b>{fmt2(c.spend)}</b>
                    </div>
                  )}

                  {!c.winddown && c.buckets.map((b) => (
                    <div key={b.id} style={{ marginBottom: 10 }}>
                      <div style={{ ...row, marginBottom: 4 }}>
                        <span style={tiny}>{b.label} · {b.rateLabel}</span>
                        <span style={{ fontSize: 11, color: b.remainingSpend <= 0 ? "#EF4444" : "#888" }}>
                          {fmt(b.usedSpend)} / {fmt(b.capSpend)} {b.remainingSpend <= 0 ? "· full" : `· ${fmt(b.remainingSpend)} left`}
                        </span>
                      </div>
                      <Bar pct={(b.usedSpend / b.capSpend) * 100} color={b.remainingSpend <= 0 ? "#EF4444" : accent} />
                    </div>
                  ))}

                  {!c.winddown && c.minSpend && (
                    <div style={{ marginBottom: 10 }}>
                      <div style={{ ...row, marginBottom: 4 }}>
                        <span style={tiny}>Min spend to unlock bonus</span>
                        <span style={{ fontSize: 11, color: c.minSpend.met ? "#22C55E" : "#F97316" }}>
                          {fmt(c.minSpend.spend)} / {fmt(c.minSpend.required)} {c.minSpend.met ? "· unlocked" : `· ${fmt(c.minSpend.required - c.minSpend.spend)} to go`}
                        </span>
                      </div>
                      <Bar pct={(c.minSpend.spend / c.minSpend.required) * 100} color={c.minSpend.met ? "#22C55E" : "#F97316"} />
                    </div>
                  )}

                  <div style={{ ...row, fontSize: 12, marginTop: 4, color: nb ? dueColor(nb.daysToDue) : "#22C55E" }}>
                    <span>{nb ? `Bill ${shortDate(nb.dueDate)}` : "Bill paid ✓"}</span>
                    <span>{nb ? dueText(nb.daysToDue) : ""}</span>
                  </div>
                  {!c.winddown && <div style={{ ...tiny, marginTop: 2 }}>Next statement {shortDate(c.nextStatement)}</div>}
                </div>
              );
            })}
          </div>
        )}

        {tab === "guide" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={tiny}>Which card for which spend. Edit the Guide tab in your sheet and this updates. Bars are live.</div>
            {guideRows.length === 0 && <div style={{ ...tiny, textAlign: "center", padding: 24 }}>No guide yet. Run setupFresh once.</div>}
            {guideRows.map((g, i) => {
              const accent = accentFor(g.card);
              const lv = g.live;
              const full = lv && lv.remaining <= 0;
              return (
                <div key={i} style={{ ...box, padding: "13px 14px", position: "relative", overflow: "hidden" }}>
                  <div style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: 3, background: accent }} />
                  <div style={{ ...tiny, marginBottom: 3 }}>{g.spend}</div>
                  <div style={{ ...row, marginBottom: 4 }}>
                    <span style={{ fontSize: 15, fontWeight: 600, color: accent }}>{g.card}</span>
                    {g.miles && <span style={{ fontSize: 12, color: "#22C55E", fontWeight: 600 }}>{g.miles}</span>}
                  </div>
                  {g.notes && <div style={{ fontSize: 12, color: "#999", marginBottom: lv ? 8 : 0 }}>{g.notes}</div>}
                  {lv && (
                    <div>
                      <div style={{ ...row, marginBottom: 4 }}>
                        <span style={tiny}>{lv.label}</span>
                        <span style={{ fontSize: 11, color: full ? "#EF4444" : "#888" }}>{fmt(lv.used)} / {fmt(lv.cap)} {full ? "· full" : `· ${fmt(lv.remaining)} left`}</span>
                      </div>
                      <Bar pct={(lv.used / lv.cap) * 100} color={full ? "#EF4444" : accent} />
                    </div>
                  )}
                  {full && g.thenCard && (
                    <div style={{ fontSize: 12, color: "#F97316", marginTop: 8 }}>
                      ➜ Cap full: use {g.thenCard}{g.thenLive ? ` (${fmt(Math.max(0, g.thenLive.remaining))} left)` : ""}
                    </div>
                  )}
                </div>
              );
            })}
            {guideNotes.map((n, i) => <div key={"n" + i} style={{ ...tiny, lineHeight: 1.5 }}>• {n.spend}</div>)}
          </div>
        )}

        {tab === "bills" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={tiny}>Tick a bill once you've paid it. Amounts can be typed into the Bills tab of your sheet.</div>
            {bills.length === 0 && <div style={{ ...tiny, textAlign: "center", padding: 24 }}>No bills yet.</div>}
            {bills.map((b) => (
              <div key={b.id} onClick={() => togglePaid(b)} style={{ ...box, ...row, padding: "13px 14px", opacity: b.paid ? 0.55 : 1, cursor: "pointer", borderColor: !b.paid && b.daysToDue <= 3 ? "rgba(239,68,68,0.4)" : "rgba(255,255,255,0.08)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 24, height: 24, borderRadius: 7, border: "2px solid " + (b.paid ? "#22C55E" : "#555"), background: b.paid ? "#22C55E" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", color: "#000", fontSize: 15, fontWeight: 700 }}>
                    {b.paid ? "✓" : ""}
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 500, textDecoration: b.paid ? "line-through" : "none" }}>{b.card}</div>
                    <div style={tiny}>Statement {shortDate(b.statementDate)}{b.amount > 0 ? ` · ${fmt2(b.amount)}` : ""}</div>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{shortDate(b.dueDate)}</div>
                  <div style={{ fontSize: 11, color: b.paid ? "#22C55E" : dueColor(b.daysToDue) }}>{b.paid ? `paid ${shortDate(b.paidOn)}` : dueText(b.daysToDue)}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "spending" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", gap: 6, marginBottom: 4 }}>
              {[["full", "Full card spend"], ["share", "My share"]].map(([id, label]) => (
                <button key={id} onClick={() => setView(id)} style={{ padding: "6px 14px", borderRadius: 99, fontSize: 12, border: "1px solid rgba(255,255,255,0.12)", background: view === id ? "#fff" : "transparent", color: view === id ? "#000" : "#888" }}>{label}</button>
              ))}
            </div>
            {cats.length === 0 && <div style={{ ...tiny, textAlign: "center", padding: 24 }}>No spend logged this month yet.</div>}
            {cats.map((c) => (
              <div key={c.name} style={box}>
                <div style={{ ...row, marginBottom: 8 }}>
                  <span style={{ fontSize: 14 }}>{CAT_ICONS[c.name] || "💳"} {c.name}</span>
                  <span style={{ fontSize: 14, fontWeight: 700 }}>{fmt2(c.value)} <span style={{ ...tiny, marginLeft: 4 }}>{((c.value / catTotal) * 100).toFixed(0)}%</span></span>
                </div>
                <Bar pct={(c.value / cats[0].value) * 100} color="linear-gradient(90deg,#3B82F6,#22C55E)" />
              </div>
            ))}
            {cats.length > 0 && <div style={{ ...box, ...row, fontSize: 14 }}><span>Total this month</span><b>{fmt2(catTotal)}</b></div>}
          </div>
        )}

        {tab === "recent" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {(data?.recent || []).map((r) => (
              <div key={r.id + r.date + r.amount} style={{ ...box, ...row, padding: "11px 14px" }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500, color: r.category === "Uncategorised" ? "#FDBA74" : "#fff" }}>
                    {CAT_ICONS[r.category] || "💳"} {r.merchant || r.category}
                  </div>
                  <div style={tiny}>{shortDate(r.date)} · {r.category} · {r.card}{r.split && r.split !== "Self" ? ` · 👥 ${r.split}` : ""}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>{fmt2(r.amount)}</div>
                  {r.split && r.split !== "Self" && <div style={tiny}>your share {fmt2(r.share)}</div>}
                </div>
              </div>
            ))}
            {data && data.recent.length === 0 && <div style={{ ...tiny, textAlign: "center", padding: 24 }}>Nothing logged yet.</div>}
          </div>
        )}
      </div>
    </div>
  );
}
