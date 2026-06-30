import React, { useState, useEffect, useCallback } from "react";
import { getCropPrices } from "../api/market";

export default function Market() {
  const [prices, setPrices] = useState([]);
  const [prev, setPrev] = useState({});
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("name");
  const [countdown, setCountdown] = useState(30);

  const refresh = useCallback(() => {
    const oldMap = {};
    prices.forEach(p => { oldMap[p.crop] = p.price; });
    setPrev(oldMap);
    const d = getCropPrices();
    setPrices(d);
    setCountdown(30);
  }, [prices]);

  useEffect(() => { setPrices(getCropPrices()); }, []);
  useEffect(() => {
    const iv = setInterval(refresh, 30000);
    return () => clearInterval(iv);
  }, [refresh]);
  useEffect(() => {
    const iv = setInterval(() => setCountdown(c => c > 0 ? c - 1 : 30), 1000);
    return () => clearInterval(iv);
  }, []);

  const rising  = prices.filter(p => p.change > 0).length;
  const falling = prices.filter(p => p.change < 0).length;
  const stable  = prices.filter(p => p.change === 0).length;

  let filtered = prices.filter(p => p.crop.toLowerCase().includes(search.toLowerCase()));
  if (sort === "name") filtered.sort((a,b) => a.crop.localeCompare(b.crop));
  else if (sort === "price_high") filtered.sort((a,b) => b.price - a.price);
  else if (sort === "price_low") filtered.sort((a,b) => a.price - b.price);
  else if (sort === "change") filtered.sort((a,b) => b.change - a.change);

  return (
    <div className="animate-in">
      <div className="page-header">
        <div style={{ display:"flex", alignItems:"center", gap:12, flexWrap:"wrap" }}>
          <div>
            <div className="page-eyebrow">MARKET INTELLIGENCE</div>
            <div className="page-title">💰 Live Market Rates</div>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginLeft:"auto" }}>
            <div className="live-dot" />
            <span className="badge badge-green">LIVE</span>
            <span style={{ fontSize:12, color:"var(--text-muted)" }}>Refresh in {countdown}s</span>
          </div>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card stat-card-green animate-in stagger-1"><div className="stat-label">RISING</div><div className="stat-value">{rising}</div></div>
        <div className="stat-card stat-card-orange animate-in stagger-2"><div className="stat-label">FALLING</div><div className="stat-value">{falling}</div></div>
        <div className="stat-card stat-card-blue animate-in stagger-3"><div className="stat-label">STABLE</div><div className="stat-value">{stable}</div></div>
        <div className="stat-card stat-card-purple animate-in stagger-4"><div className="stat-label">TOTAL</div><div className="stat-value">{prices.length}</div></div>
      </div>

      <div className="glass-card mb-4" style={{ display:"flex", gap:12, flexWrap:"wrap" }}>
        <input className="form-input" placeholder="🔍 Search crops..." style={{ flex:1, minWidth:200 }} value={search} onChange={e=>setSearch(e.target.value)} />
        <select className="form-input" style={{ width:180 }} value={sort} onChange={e=>setSort(e.target.value)}>
          <option value="name">Sort by Name</option>
          <option value="price_high">Price: High → Low</option>
          <option value="price_low">Price: Low → High</option>
          <option value="change">Change %</option>
        </select>
      </div>

      <div className="glass-card glass-card-flush">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Crop</th><th>Price (₹/quintal)</th><th>Trend</th><th>24h Change</th><th>Market</th><th>Updated</th></tr></thead>
            <tbody>
              {filtered.map((p,i) => {
                const changed = prev[p.crop] && prev[p.crop] !== p.price;
                return (
                  <tr key={i} className={changed ? (p.change > 0 ? "flash-green" : "flash-red") : ""}>
                    <td style={{ fontWeight:600 }}>{p.crop}</td>
                    <td style={{ fontFamily:"Sora,sans-serif", fontWeight:700 }}>₹{p.price.toLocaleString()}</td>
                    <td><span style={{ color:p.change>0?"var(--primary)":p.change<0?"var(--red)":"var(--text-muted)", fontWeight:700 }}>{p.change>0?"▲":p.change<0?"▼":"—"}</span></td>
                    <td style={{ fontWeight:600, color:p.change>0?"var(--primary)":p.change<0?"var(--red)":"var(--text-muted)" }}>{p.change>0?"+":""}{p.change.toFixed(2)}%</td>
                    <td style={{ fontSize:12 }}>{p.market}</td>
                    <td style={{ fontSize:12, color:"var(--text-muted)" }}>{p.updated}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
