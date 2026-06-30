import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";

const TABS = ["🔔 Notifications","🎨 Appearance","🌐 Localization","🔒 Security"];

function Toggle({ active, onToggle }) {
  return <div className={`toggle${active?" active":""}`} onClick={onToggle}><div className="toggle-knob" /></div>;
}

export default function Settings() {
  const { lang, switchLang } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState(0);
  const [notifs, setNotifs] = useState({ email:true, push:true, newsletter:false, weather:true, crop:true });
  const [fontSize, setFontSize] = useState("medium");
  const [dateFormat, setDateFormat] = useState("DD/MM/YYYY");
  const [pw, setPw] = useState({ current:"", new_pw:"", confirm:"" });
  const [showModal, setShowModal] = useState(false);

  const toggleNotif = (k) => setNotifs({...notifs,[k]:!notifs[k]});

  const changePw = (e) => {
    e.preventDefault();
    if (!pw.current || !pw.new_pw) return toast("Fill all fields","warning");
    if (pw.new_pw !== pw.confirm) return toast("Passwords don't match","error");
    if (pw.new_pw.length < 6) return toast("Min 6 characters","warning");
    toast("Password updated! 🔒","success");
    setPw({ current:"", new_pw:"", confirm:"" });
  };

  return (
    <div className="animate-in" style={{ maxWidth:800, margin:"0 auto" }}>
      <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:6 }}>
        <span className="badge badge-gold">⚡ PREMIUM SETTINGS</span>
      </div>
      <div className="page-title mb-4">Settings & Preferences</div>

      <div className="tabs">{TABS.map((t,i)=><button key={i} className={`tab${tab===i?" active":""}`} onClick={()=>setTab(i)}>{t}</button>)}</div>

      <div className="glass-card">
        {/* Notifications */}
        {tab===0 && (
          <>
            {[
              {k:"email",icon:"📧",label:"Email Notifications",desc:"Receive analysis reports via email"},
              {k:"push",icon:"🔔",label:"Push Notifications",desc:"Get instant alerts on your device"},
              {k:"newsletter",icon:"📰",label:"Newsletter",desc:"Weekly farming tips and insights"},
              {k:"weather",icon:"🌤️",label:"Weather Alerts",desc:"Severe weather warnings for your area"},
              {k:"crop",icon:"🌱",label:"Crop Reminders",desc:"Seasonal planting and harvesting reminders"},
            ].map((item,i) => (
              <div key={i} className="setting-row">
                <div className="setting-left">
                  <div className="setting-icon">{item.icon}</div>
                  <div><div className="setting-label">{item.label}</div><div className="setting-desc">{item.desc}</div></div>
                </div>
                <Toggle active={notifs[item.k]} onToggle={() => toggleNotif(item.k)} />
              </div>
            ))}
          </>
        )}

        {/* Appearance */}
        {tab===1 && (
          <>
            <div className="setting-row">
              <div className="setting-left">
                <div className="setting-icon">🎨</div>
                <div><div className="setting-label">Theme</div><div className="setting-desc">Choose your preferred theme</div></div>
              </div>
              <div style={{ display:"flex", gap:8 }}>
                <button className="btn btn-primary btn-sm">☀️ Light</button>
                <button className="btn btn-outline btn-sm" style={{ opacity:0.5 }}>🌙 Dark</button>
              </div>
            </div>
            <div className="setting-row">
              <div className="setting-left">
                <div className="setting-icon">🔤</div>
                <div><div className="setting-label">Font Size</div><div className="setting-desc">Adjust text size</div></div>
              </div>
              <div style={{ display:"flex", gap:6 }}>
                {["small","medium","large"].map(s => (
                  <button key={s} className={`btn btn-sm ${fontSize===s?"btn-primary":"btn-outline"}`} onClick={() => setFontSize(s)}>
                    {s.charAt(0).toUpperCase()+s.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Localization */}
        {tab===2 && (
          <>
            <div className="setting-row">
              <div className="setting-left">
                <div className="setting-icon">🌐</div>
                <div><div className="setting-label">Language</div><div className="setting-desc">Select your preferred language</div></div>
              </div>
              <select className="form-input" style={{ width:160 }} value={lang} onChange={e=>switchLang(e.target.value)}>
                <option value="en">English</option>
                <option value="te">తెలుగు</option>
                <option value="hi">हिंदी</option>
              </select>
            </div>
            <div className="setting-row">
              <div className="setting-left">
                <div className="setting-icon">📅</div>
                <div><div className="setting-label">Date Format</div><div className="setting-desc">Choose how dates are displayed</div></div>
              </div>
              <select className="form-input" style={{ width:160 }} value={dateFormat} onChange={e=>setDateFormat(e.target.value)}>
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              </select>
            </div>
          </>
        )}

        {/* Security */}
        {tab===3 && (
          <>
            <div className="section-title">🔐 Change Password</div>
            <form onSubmit={changePw}>
              <div className="form-group mb-3">
                <label className="form-label">Current Password</label>
                <input className="form-input" type="password" value={pw.current} onChange={e=>setPw({...pw,current:e.target.value})} />
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <input className="form-input" type="password" value={pw.new_pw} onChange={e=>setPw({...pw,new_pw:e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm Password</label>
                  <input className="form-input" type="password" value={pw.confirm} onChange={e=>setPw({...pw,confirm:e.target.value})} />
                </div>
              </div>
              <button className="btn btn-primary" type="submit" style={{ marginTop:12 }}>🔒 Change Password</button>
            </form>

            <div style={{ marginTop:32, padding:20, background:"rgba(239,68,68,0.04)", border:"1px solid rgba(239,68,68,0.15)", borderRadius:"var(--radius-sm)" }}>
              <div style={{ fontSize:14, fontWeight:700, color:"var(--red)", marginBottom:6 }}>⚠️ Danger Zone</div>
              <div style={{ fontSize:13, color:"var(--text-secondary)", marginBottom:12 }}>Permanently delete your account and all associated data.</div>
              <button className="btn btn-danger btn-sm" onClick={() => setShowModal(true)}>🗑️ Delete Account</button>
            </div>
          </>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-card" onClick={e=>e.stopPropagation()}>
            <div style={{ fontSize:40, textAlign:"center", marginBottom:16 }}>⚠️</div>
            <h3 style={{ fontFamily:"Sora,sans-serif", textAlign:"center", marginBottom:8 }}>Delete Account?</h3>
            <p style={{ textAlign:"center", fontSize:13, color:"var(--text-secondary)", lineHeight:1.7, marginBottom:24 }}>
              This action cannot be undone. All your data, analyses, and saved results will be permanently deleted.
            </p>
            <div style={{ display:"flex", gap:10, justifyContent:"center" }}>
              <button className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={() => { setShowModal(false); toast("Account deletion is not available in demo","info"); }}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
