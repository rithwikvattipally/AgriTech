import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "../translations";
import { api } from "../api/backend";

export default function Dashboard() {
  const { user, token, lang } = useAuth();
  const T = useTranslation(lang);
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const ACTIONS = [
    { to:"/diagnose",  icon:"🔬", title:T("diagnose"),   desc:lang==="te"?"AI వ్యాధి గుర్తింపు":lang==="hi"?"AI रोग पहचान":"AI disease detection" },
    { to:"/recommend", icon:"🌱", title:T("recommend"),    desc:lang==="te"?"పంట సిఫారసులు":lang==="hi"?"फसल सिफारिशें":"Crop recommendations" },
    { to:"/analytics", icon:"📈", title:T("analytics"),   desc:lang==="te"?"50-సంవత్సర డేటా":lang==="hi"?"50-वर्ष डेटा":"50-year data trends" },
    { to:"/weather",   icon:"🌤️", title:T("weather"),     desc:lang==="te"?"లైవ్ అంచనాలు":lang==="hi"?"लाइव पूर्वानुमान":"Live forecasts" },
    { to:"/market",    icon:"💰", title:T("market"),      desc:lang==="te"?"రియల్-టైమ్ ధరలు":lang==="hi"?"रीयल-टाइम भाव":"Real-time prices" },
    { to:"/subsidies", icon:"🏛️", title:T("subsidies"),   desc:lang==="te"?"ప్రభుత్వ పథకాలు":lang==="hi"?"सरकारी योजनाएं":"Govt. schemes" },
  ];

  useEffect(() => {
    Promise.all([
      api.userStats(token).catch(() => null),
      api.allHistory(token).catch(() => null),
    ]).then(([s, h]) => {
      setStats(s || { total_diagnoses:0, total_recommendations:0, total_saved:0 });
      const list = Array.isArray(h) ? h : (h?.history || []);
      setHistory(list);
    }).finally(() => setLoading(false));
  }, [token]);

  if (loading) return <div className="loading-screen"><div className="spinner spinner-lg" /><p className="text-muted">{T("loading")}</p></div>;

  const s = stats || {};
  const totalActs = (s.total_diagnoses||0) + (s.total_recommendations||0);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? T("good_morning") : hour < 17 ? T("good_afternoon") : T("good_evening");

  const diagCount = history.filter(h => h.type==="diagnosis").length;
  const recCount = history.filter(h => h.type==="recommendation").length;

  return (
    <div className="animate-in">
      {/* Welcome Banner */}
      <div className="welcome-banner">
        <div style={{ position:"relative", zIndex:1 }}>
          <h1 style={{ fontFamily:"Sora,sans-serif", fontSize:"clamp(1.4rem,3vw,1.9rem)", marginBottom:8 }}>
            🌾 {greeting}, {user?.username || T("farmer")}!
          </h1>
          <div style={{ display:"flex", gap:20, flexWrap:"wrap", fontSize:13, color:"var(--text-secondary)" }}>
            <span>🤖 {T("ai_powered")}</span>
            <span>📡 {T("realtime_insights")}</span>
            <span>🎯 97.82% {T("accuracy")}</span>
          </div>
        </div>
        <div style={{ position:"absolute", right:30, top:"50%", transform:"translateY(-50%)", fontSize:56, opacity:0.12 }}>🚀</div>
      </div>

      {/* 4 Stat Cards */}
      <div className="stat-grid">
        {[
          { label:T("total_diagnoses").toUpperCase(),  val: s.total_diagnoses || 0,       icon:"🔬", cls:"stat-card-green" },
          { label:T("recommendations").toUpperCase(),  val: s.total_recommendations || 0, icon:"🌱", cls:"stat-card-purple" },
          { label:T("saved_results").toUpperCase(),    val: s.total_saved || 0,           icon:"🔖", cls:"stat-card-blue" },
          { label:T("total_activities").toUpperCase(),  val: totalActs,                    icon:"📊", cls:"stat-card-orange" },
        ].map((c, i) => (
          <div key={i} className={`stat-card ${c.cls} animate-in stagger-${i + 1}`}>
            <div className="stat-row">
              <div>
                <div className="stat-label">{c.label}</div>
                <div className="stat-value">{c.val}</div>
              </div>
              <div className="stat-icon-wrap" style={{ background:"rgba(0,0,0,0.05)" }}>{c.icon}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="section-title">⚡ {T("quick_actions")}</div>
      <div className="action-grid">
        {ACTIONS.map((a, i) => (
          <div key={i} className={`action-card animate-in stagger-${i + 1}`} onClick={() => navigate(a.to)}>
            <div className="action-icon">{a.icon}</div>
            <div className="action-title">{a.title}</div>
            <div className="action-desc">{a.desc}</div>
          </div>
        ))}
      </div>

      {/* Bottom: History + Summary */}
      <div className="grid-2">
        <div className="glass-card">
          <div className="section-title">📋 {T("recent_activity")}</div>
          {history.length === 0 ? (
            <div className="empty-state" style={{ padding:"20px 0" }}>
              <div className="empty-icon">📋</div>
              <div className="empty-title">{T("no_activity")}</div>
              <div className="empty-desc">{lang==="te"?"పంట నిర్ధారణ లేదా సిఫారసు ప్రారంభించండి":lang==="hi"?"फसल निदान या सिफारिश से शुरू करें":"Start by diagnosing a crop or getting a recommendation"}</div>
              <button className="btn btn-primary btn-sm" style={{ marginTop:12 }} onClick={() => navigate("/diagnose")}>
                🔬 {T("start_diagnosis")}
              </button>
            </div>
          ) : (
            history.slice(0, 5).map((a, i) => {
              const isDiag = a.type === "diagnosis";
              return (
                <div key={i} className="activity-item">
                  <div className={`activity-icon ${isDiag ? "stat-icon-green" : "stat-icon-gold"}`}>
                    {isDiag ? "🔬" : "🌱"}
                  </div>
                  <div className="activity-info">
                    <div className="activity-name">
                      {isDiag ? (a.ml_disease || a.disease || T("diagnosis")) : (a.top_crops?.[0]?.crop || a.crop || T("recommendation"))}
                    </div>
                    <div className="activity-time">
                      {a.created_at ? new Date(a.created_at).toLocaleDateString(lang==="te"?"te-IN":lang==="hi"?"hi-IN":"en-IN",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}) : ""}
                    </div>
                  </div>
                  <span className={`badge ${isDiag ? "badge-green" : "badge-gold"}`}>{isDiag ? T("diagnosis") : T("recommendation")}</span>
                </div>
              );
            })
          )}
          {history.length > 5 && (
            <button className="btn btn-ghost btn-sm w-full" style={{marginTop:8}} onClick={()=>navigate("/history")}>
              {T("view_all")} →
            </button>
          )}
        </div>

        <div className="glass-card">
          <div className="section-title">📊 {T("activity_summary")}</div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:20 }}>
            <div style={{ textAlign:"center", padding:16, background:"linear-gradient(135deg,rgba(22,163,74,0.06),rgba(22,163,74,0.02))", borderRadius:"var(--radius-sm)", border:"1px solid rgba(22,163,74,0.1)" }}>
              <div style={{ fontFamily:"Sora,sans-serif", fontSize:28, fontWeight:900, color:"var(--primary)" }}>{diagCount}</div>
              <div style={{ fontSize:11, color:"var(--text-muted)", fontWeight:600, marginTop:4 }}>{T("total_diagnoses").toUpperCase()}</div>
            </div>
            <div style={{ textAlign:"center", padding:16, background:"linear-gradient(135deg,rgba(245,158,11,0.06),rgba(245,158,11,0.02))", borderRadius:"var(--radius-sm)", border:"1px solid rgba(245,158,11,0.1)" }}>
              <div style={{ fontFamily:"Sora,sans-serif", fontSize:28, fontWeight:900, color:"var(--accent)" }}>{recCount}</div>
              <div style={{ fontSize:11, color:"var(--text-muted)", fontWeight:600, marginTop:4 }}>{T("recommendations").toUpperCase()}</div>
            </div>
          </div>
          
          {totalActs === 0 ? (
            <div style={{textAlign:"center",padding:"16px 0"}}>
              <div style={{fontSize:13,color:"var(--text-muted)"}}>{lang==="te"?"మీ కార్యకలాప సారాంశం చూడటానికి AgriTech వాడటం ప్రారంభించండి":lang==="hi"?"अपना गतिविधि सारांश देखने के लिए AgriTech का उपयोग शुरू करें":"No analysis data yet. Start using AgriTech to see your activity summary."}</div>
            </div>
          ) : (
            <>
              <div className="section-title" style={{fontSize:13,marginTop:4}}>{T("usage_breakdown")}</div>
              <div style={{display:"flex",flexDirection:"column",gap:10}}>
                <div>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:4}}>
                    <span style={{fontWeight:600}}>🔬 {T("total_diagnoses")}</span>
                    <span style={{fontWeight:700,color:"var(--primary)"}}>{totalActs > 0 ? Math.round(diagCount/totalActs*100) : 0}%</span>
                  </div>
                  <div className="progress-track"><div className="progress-fill" style={{width:`${totalActs > 0 ? diagCount/totalActs*100 : 0}%`}} /></div>
                </div>
                <div>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:4}}>
                    <span style={{fontWeight:600}}>🌱 {T("recommendations")}</span>
                    <span style={{fontWeight:700,color:"var(--accent)"}}>{totalActs > 0 ? Math.round(recCount/totalActs*100) : 0}%</span>
                  </div>
                  <div className="progress-track"><div className="progress-fill" style={{width:`${totalActs > 0 ? recCount/totalActs*100 : 0}%`,background:"var(--accent)"}} /></div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
