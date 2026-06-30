import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import { api } from "../api/backend";

const TABS = ["All","Diagnosis","Recommendation"];

export default function History() {
  const { token } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState(0);
  const [data, setData] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      let res;
      if (tab===0) res = await api.allHistory(token);
      else if (tab===1) res = await api.diagnosisHistory(token);
      else res = await api.recommendationHistory(token);
      const list = Array.isArray(res) ? res : (res?.history || []);
      setData(list);
    } catch { toast("Failed to load history","error"); setData([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [tab, token]); // eslint-disable-line

  const filtered = data.filter(d => {
    const name = d.ml_disease || d.disease || d.crop || d.top_crops?.[0]?.crop || "";
    return name.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="animate-in">
      <div className="page-header">
        <div className="page-eyebrow">RECORDS</div>
        <div className="page-title">📋 Analysis History</div>
        <div className="page-sub">View all your past diagnoses and recommendations</div>
      </div>

      <div className="tabs">{TABS.map((t,i)=><button key={i} className={`tab${tab===i?" active":""}`} onClick={()=>setTab(i)}>{t}</button>)}</div>

      <div className="glass-card mb-4">
        <input className="form-input" placeholder="🔍 Search records..." value={search} onChange={e=>setSearch(e.target.value)} />
      </div>

      {loading ? (
        <div className="loading-screen"><div className="spinner spinner-lg" /><p className="text-muted">Loading...</p></div>
      ) : filtered.length === 0 ? (
        <div className="glass-card empty-state"><div className="empty-icon">📋</div><div className="empty-title">No records found</div><div className="empty-desc">Your analysis history will appear here</div></div>
      ) : (
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          {filtered.map((item, i) => {
            const isDiag = item.type === "diagnosis";
            const name = isDiag ? (item.ml_disease || item.disease || "Diagnosis") : (item.top_crops?.[0]?.crop || item.crop || "Recommendation");
            const date = item.created_at ? new Date(item.created_at).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}) : "";
            const isOpen = expanded === i;

            return (
              <div key={i} className="glass-card animate-in" style={{ cursor:"pointer", padding:isOpen?"20px":"16px 20px" }} onClick={() => setExpanded(isOpen ? null : i)}>
                <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                  <div className={`activity-icon ${isDiag ? "stat-icon-green" : "stat-icon-gold"}`}>{isDiag ? "🔬" : "🌱"}</div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:600, fontSize:14, color:"var(--text)" }}>{name}</div>
                    <div style={{ fontSize:12, color:"var(--text-muted)" }}>{date}</div>
                  </div>
                  <span className={`badge ${isDiag ? "badge-green" : "badge-gold"}`}>{item.type}</span>
                  <span style={{ fontSize:14, color:"var(--text-muted)", transform:isOpen?"rotate(180deg)":"", transition:"transform 0.2s" }}>▼</span>
                </div>
                {isOpen && (
                  <div style={{ marginTop:14, paddingTop:14, borderTop:"1px solid var(--border-light)", animation:"fadeIn 0.2s" }}>
                    {isDiag ? (
                      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, fontSize:13 }}>
                        <div><span style={{color:"var(--text-muted)"}}>Disease:</span> <strong>{item.ml_disease||item.disease||"—"}</strong></div>
                        <div><span style={{color:"var(--text-muted)"}}>Severity:</span> <strong>{item.diagnosis?.severity||"—"}</strong></div>
                        <div><span style={{color:"var(--text-muted)"}}>Soil:</span> <strong>{item.soil_type||"—"}</strong></div>
                        <div><span style={{color:"var(--text-muted)"}}>Source:</span> <span className="badge badge-blue">{item.source||"—"}</span></div>
                      </div>
                    ) : (
                      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, fontSize:13 }}>
                        <div><span style={{color:"var(--text-muted)"}}>Crop:</span> <strong>{item.top_crops?.[0]?.crop||item.crop||"—"}</strong></div>
                        <div><span style={{color:"var(--text-muted)"}}>Method:</span> <strong>{item.method||"—"}</strong></div>
                        <div><span style={{color:"var(--text-muted)"}}>Confidence:</span> <strong>{item.top_crops?.[0]?.confidence||"—"}%</strong></div>
                        <div><span style={{color:"var(--text-muted)"}}>Source:</span> <span className="badge badge-gold">{item.source||"—"}</span></div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
