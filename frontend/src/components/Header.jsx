import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const LANGS = [
  { code: "en", label: "English", flag: "GB" },
  { code: "hi", label: "हिंदी",  flag: "IN" },
  { code: "te", label: "తెలుగు", flag: "IN" },
];

const NOTIFS = [
  { id: 1, icon: "✅", title: "Diagnosis Complete", desc: "Tomato leaf blight detected with 94% confidence", time: "2m ago" },
  { id: 2, icon: "⚠️", title: "Weather Alert", desc: "Heavy rainfall expected in your region tomorrow", time: "1h ago" },
  { id: 3, icon: "ℹ️", title: "New Subsidy", desc: "PM-KISAN installment ₹2,000 credited", time: "3h ago" },
];

export default function Header({ title }) {
  const { user, lang, switchLang, logout } = useAuth();
  const navigate = useNavigate();
  const [openDd, setOpenDd] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpenDd(null);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const toggle = (key) => setOpenDd(prev => prev === key ? null : key);
  const currentLang = LANGS.find(l => l.code === lang) || LANGS[0];

  return (
    <header className="header" ref={ref}>
      <div className="header-title">{title}</div>

      <div className="header-right">
        {/* Language */}
        <div className="relative">
          <button className="header-btn" onClick={() => toggle("lang")} title="Language">
            🌐 <span style={{ fontSize: 12, fontWeight: 600, marginLeft: 2 }}>{currentLang.code.toUpperCase()}</span>
            <span style={{ fontSize: 10, marginLeft: 2 }}>▾</span>
          </button>
          {openDd === "lang" && (
            <div className="dropdown" style={{ minWidth: 180 }}>
              {LANGS.map(l => (
                <div
                  key={l.code}
                  className={`dropdown-item${lang === l.code ? " active" : ""}`}
                  onClick={() => { switchLang(l.code); setOpenDd(null); }}
                >
                  <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)", width: 24 }}>{l.flag}</span>
                  <span style={{ flex: 1 }}>{l.label}</span>
                  {lang === l.code && <span style={{ color: "var(--primary)", fontWeight: 700 }}>✓</span>}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="relative">
          <button className="header-btn" onClick={() => toggle("notif")}>
            🔔
            <span className="header-badge">3</span>
          </button>
          {openDd === "notif" && (
            <div className="dropdown" style={{ minWidth: 320, right: -40 }}>
              <div className="dropdown-header" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontWeight: 700, fontSize: 14 }}>Notifications</span>
                <span style={{ fontSize: 11, color: "var(--primary)", cursor: "pointer", fontWeight: 600 }}>Mark all read</span>
              </div>
              {NOTIFS.map(n => (
                <div key={n.id} className="dropdown-item" style={{ alignItems: "flex-start", gap: 12, padding: "12px" }}>
                  <span style={{ fontSize: 18, marginTop: 2 }}>{n.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: "var(--text)" }}>{n.title}</div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2, lineHeight: 1.4 }}>{n.desc}</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>{n.time}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* User */}
        <div className="relative">
          <button className="header-user-btn" onClick={() => toggle("user")}>
            <div className="header-avatar">{(user?.username || "U")[0].toUpperCase()}</div>
            <div style={{ textAlign: "left" }}>
              <div className="header-username">{user?.username || "Farmer"}</div>
              <div className="header-role">Farmer</div>
            </div>
            <span style={{ fontSize: 10, color: "var(--text-muted)", marginLeft: 4 }}>▾</span>
          </button>
          {openDd === "user" && (
            <div className="dropdown" style={{ minWidth: 200 }}>
              <div className="dropdown-header">
                <div style={{ fontWeight: 700, fontSize: 14 }}>{user?.username || "Farmer"}</div>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{user?.email || ""}</div>
              </div>
              <div className="dropdown-item" onClick={() => { navigate("/profile"); setOpenDd(null); }}>
                <span>👤</span> Profile
              </div>
              <div className="dropdown-item" onClick={() => { navigate("/settings"); setOpenDd(null); }}>
                <span>⚙️</span> Settings
              </div>
              <div className="dropdown-divider" />
              <div className="dropdown-item danger" onClick={() => { logout(); navigate("/"); }}>
                <span>🚪</span> Sign out
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
