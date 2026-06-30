import React, { useState } from "react";
import { subsidiesData } from "../api/market";

const CATS = ["All","Agriculture","Insurance","Organic","Finance","Equipment","Horticulture"];

export default function Subsidies() {
  const [cat, setCat] = useState("All");
  const [expanded, setExpanded] = useState(null);

  const schemes = (subsidiesData || []).filter(s => cat === "All" || s.category === cat);

  return (
    <div className="animate-in">
      <div className="page-header">
        <div className="page-eyebrow">GOVERNMENT SCHEMES</div>
        <div className="page-title">🏛️ Subsidies & Schemes</div>
        <div className="page-sub">Explore government agricultural schemes and subsidies for farmers</div>
      </div>

      <div className="tabs mb-4">
        {CATS.map(c => <button key={c} className={`tab${cat === c ? " active" : ""}`} onClick={() => setCat(c)}>{c}</button>)}
      </div>

      <div className="grid-2">
        {schemes.length === 0 ? (
          <div className="glass-card empty-state" style={{ gridColumn:"1/-1" }}>
            <div className="empty-icon">🏛️</div>
            <div className="empty-title">No schemes in this category</div>
          </div>
        ) : schemes.map((s, i) => (
          <div key={i} className={`subsidy-card animate-in stagger-${(i%6)+1}`} onClick={() => setExpanded(expanded === i ? null : i)}>
            <div style={{ display:"flex", alignItems:"flex-start", gap:14 }}>
              <div style={{ fontSize:32 }}>{s.icon || "🏛️"}</div>
              <div style={{ flex:1 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:8 }}>
                  <div style={{ fontFamily:"Sora,sans-serif", fontSize:15, fontWeight:700, color:"var(--text)" }}>{s.name}</div>
                  <span className="badge badge-green">{s.amount || "—"}</span>
                </div>
                <div style={{ fontSize:13, color:"var(--text-secondary)", marginTop:6, lineHeight:1.6 }}>{s.description}</div>
                <span className="badge badge-gray" style={{ marginTop:8 }}>{s.category}</span>
              </div>
            </div>
            {expanded === i && (
              <div className="subsidy-expanded">
                {s.eligibility && (
                  <div style={{ marginBottom:12 }}>
                    <div style={{ fontSize:13, fontWeight:700, marginBottom:6, color:"var(--text)" }}>📋 Eligibility</div>
                    {(Array.isArray(s.eligibility) ? s.eligibility : [s.eligibility]).map((e, j) => (
                      <div key={j} style={{ display:"flex", gap:6, fontSize:13, color:"var(--text-secondary)", marginBottom:4 }}>
                        <span style={{ color:"var(--primary)" }}>✓</span>{e}
                      </div>
                    ))}
                  </div>
                )}
                <button className="btn btn-primary btn-sm" onClick={(e) => { e.stopPropagation(); if(s.url) window.open(s.url,"_blank"); }}>
                  📝 Apply Now
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="card-accent" style={{ marginTop:24 }}>
        <div style={{ fontSize:13, color:"var(--text-secondary)", lineHeight:1.7 }}>
          ℹ️ <strong>Note:</strong> Subsidy amounts and eligibility criteria may vary by state and are subject to change. Visit the official government portals for the latest information.
        </div>
      </div>
    </div>
  );
}
