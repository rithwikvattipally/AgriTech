import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import { api } from "../api/backend";
import { LineChart, Line, BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

const GlassTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:"rgba(255,255,255,0.92)", backdropFilter:"blur(12px)", border:"1px solid rgba(0,0,0,0.06)", borderRadius:10, padding:"10px 14px", boxShadow:"0 6px 20px rgba(0,0,0,0.08)", fontSize:12 }}>
      <div style={{ fontWeight:700, marginBottom:4, color:"var(--text)" }}>{label}</div>
      {payload.map((p,i)=>(<div key={i} style={{ color:p.color, fontWeight:600 }}>{p.name}: {typeof p.value==="number"?p.value.toLocaleString():p.value}</div>))}
    </div>
  );
};

const TABS = ["📈 Yield Trend","📊 Production by State","📉 Crop Comparison","🌊 National Trend"];

export default function Analytics() {
  const { token } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState(0);
  const [opts, setOpts] = useState({ crops:[], states:[] });
  const [filters, setFilters] = useState({ crop:"Rice", state:"Karnataka", from:2010, to:2017 });
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.analyticsOptions().then(o => {
      const c = o?.crops || ["Rice","Wheat","Maize","Cotton","Sugarcane"];
      const s = o?.states || ["Karnataka","Maharashtra","Tamil Nadu","Andhra Pradesh","Uttar Pradesh"];
      setOpts({ crops:c, states:s });
    }).catch(() => {});
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      let res;
      if (tab===0) res = await api.yieldTrend(filters.state, filters.crop, filters.from, filters.to);
      else if (tab===1) res = await api.productionByState(filters.crop, filters.to);
      else if (tab===2) res = await api.cropComparison(filters.state, filters.from, filters.to);
      else res = await api.nationalTrend(filters.crop);
      setData(Array.isArray(res) ? res : (res?.data || res?.trend || []));
    } catch { toast("Failed to load chart data","error"); setData([]); }
    finally { setLoading(false); }
  }, [tab, filters, toast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const setF = (k,v) => setFilters({...filters,[k]:v});

  return (
    <div className="animate-in">
      <div className="page-header">
        <div className="page-eyebrow">DATA INSIGHTS</div>
        <div className="page-title">📈 Agricultural Analytics</div>
        <div className="page-sub">50+ years of agricultural data with AI-powered insights</div>
      </div>

      <div className="tabs">{TABS.map((t,i)=><button key={i} className={`tab${tab===i?" active":""}`} onClick={()=>setTab(i)}>{t}</button>)}</div>

      <div className="glass-card mb-4">
        <div style={{ display:"flex", gap:12, flexWrap:"wrap", alignItems:"flex-end" }}>
          {(tab===0||tab===2||tab===3) && (
            <div className="form-group" style={{ flex:1, minWidth:140 }}>
              <label className="form-label">Crop</label>
              <select className="form-input" value={filters.crop} onChange={e=>setF("crop",e.target.value)}>
                {opts.crops.map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
          )}
          {(tab===0||tab===1||tab===2) && (
            <div className="form-group" style={{ flex:1, minWidth:140 }}>
              <label className="form-label">State</label>
              <select className="form-input" value={filters.state} onChange={e=>setF("state",e.target.value)}>
                {opts.states.map(s=><option key={s}>{s}</option>)}
              </select>
            </div>
          )}
          {tab!==1 && (
            <>
              <div className="form-group" style={{ flex:1, minWidth:100 }}>
                <label className="form-label">From</label>
                <input className="form-input" type="number" value={filters.from} onChange={e=>setF("from",+e.target.value)} />
              </div>
              <div className="form-group" style={{ flex:1, minWidth:100 }}>
                <label className="form-label">To</label>
                <input className="form-input" type="number" value={filters.to} onChange={e=>setF("to",+e.target.value)} />
              </div>
            </>
          )}
          <button className="btn btn-primary" onClick={fetchData} disabled={loading}>
            {loading ? <div className="spinner spinner-white" /> : "Apply"}
          </button>
        </div>
      </div>

      <div className="glass-card">
        {loading ? (
          <div className="loading-screen" style={{ minHeight:300 }}><div className="spinner spinner-lg" /><p className="text-muted">Loading chart...</p></div>
        ) : data.length === 0 ? (
          <div className="empty-state" style={{ minHeight:300 }}><div className="empty-icon">📊</div><div className="empty-title">No data available</div><div className="empty-desc">Try changing filters</div></div>
        ) : (
          <div style={{ width:"100%", height:380 }}>
            <ResponsiveContainer>
              {tab===0 ? (
                <LineChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
                  <XAxis dataKey="year" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip content={<GlassTooltip />} />
                  <Legend />
                  <Line type="monotone" dataKey="yield" stroke="#16a34a" strokeWidth={2.5} dot={{ fill:"#16a34a", r:4 }} name="Yield (tonnes/ha)" />
                </LineChart>
              ) : tab===1 ? (
                <BarChart data={data} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
                  <XAxis type="number" fontSize={12} />
                  <YAxis type="category" dataKey="state" fontSize={11} width={100} />
                  <Tooltip content={<GlassTooltip />} />
                  <Bar dataKey="production" fill="#f59e0b" radius={[0,4,4,0]} name="Production" />
                </BarChart>
              ) : tab===2 ? (
                <BarChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
                  <XAxis dataKey="crop" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip content={<GlassTooltip />} />
                  <Bar dataKey="production" fill="#16a34a" radius={[4,4,0,0]} name="Production" />
                </BarChart>
              ) : (
                <AreaChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
                  <XAxis dataKey="year" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip content={<GlassTooltip />} />
                  <Area type="monotone" dataKey="production" stroke="#16a34a" fill="rgba(22,163,74,0.15)" strokeWidth={2} name="National Production" />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
