import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import { api } from "../api/backend";

export default function Profile() {
  const { user, token } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ full_name:"", phone:"", location:"", farm_size:"", primary_crops:"" });
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(false);
  const set = (k,v) => setForm({...form,[k]:v});

  useEffect(() => {
    api.getProfile(token).then(d => {
      if (d) setForm({
        full_name: d.full_name || d.username || "",
        phone: d.phone || "",
        location: d.location || "",
        farm_size: d.farm_size || "",
        primary_crops: d.primary_crops || "",
      });
    }).catch(()=>{});
    api.userStats(token).then(s => setStats(s||{})).catch(()=>{});
  }, [token]);

  const save = async (e) => {
    e.preventDefault(); setLoading(true);
    try { await api.updateProfile(token, form); toast("Profile updated! ✅","success"); }
    catch { toast("Failed to update","error"); }
    finally { setLoading(false); }
  };

  const initial = (user?.username || "F")[0].toUpperCase();

  return (
    <div className="animate-in" style={{ maxWidth:800, margin:"0 auto" }}>
      <div className="glass-card glass-card-flush mb-4" style={{ overflow:"hidden" }}>
        <div className="profile-banner" />
        <div style={{ padding:"0 28px 24px", position:"relative" }}>
          <div style={{ display:"flex", alignItems:"flex-end", gap:16, marginTop:-36 }}>
            <div className="profile-avatar-lg">{initial}</div>
            <div style={{ flex:1, paddingBottom:4 }}>
              <div style={{ fontFamily:"Sora,sans-serif", fontSize:20, fontWeight:800 }}>{user?.username || "Farmer"}</div>
              <div style={{ fontSize:13, color:"var(--text-muted)" }}>{user?.email || ""}</div>
            </div>
            <div style={{ display:"flex", gap:6 }}>
              <span className="badge badge-green">🌾 Farmer</span>
              <span className="badge badge-blue">✅ Active</span>
            </div>
          </div>
        </div>
      </div>

      <div className="stat-grid" style={{ gridTemplateColumns:"repeat(3,1fr)" }}>
        <div className="stat-card stat-card-green animate-in stagger-1">
          <div className="stat-label">ANALYSES THIS MONTH</div>
          <div className="stat-value">{stats.total_diagnoses || 0}</div>
        </div>
        <div className="stat-card stat-card-purple animate-in stagger-2">
          <div className="stat-label">TOTAL SAVED</div>
          <div className="stat-value">{stats.total_saved || 0}</div>
        </div>
        <div className="stat-card stat-card-orange animate-in stagger-3">
          <div className="stat-label">MEMBER SINCE</div>
          <div className="stat-value" style={{ fontSize:16 }}>{user?.created_at ? new Date(user.created_at).toLocaleDateString("en-IN",{month:"short",year:"numeric"}) : "2024"}</div>
        </div>
      </div>

      <div className="glass-card mb-4">
        <div className="section-title">👤 Personal Information</div>
        <form onSubmit={save}>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Full Name</label><input className="form-input" value={form.full_name} onChange={e=>set("full_name",e.target.value)} placeholder="Your full name" /></div>
            <div className="form-group"><label className="form-label">Email</label><input className="form-input" value={user?.email||""} readOnly style={{ opacity:0.6 }} /></div>
            <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone} onChange={e=>set("phone",e.target.value)} placeholder="+91 XXXXX XXXXX" /></div>
            <div className="form-group"><label className="form-label">Location</label><input className="form-input" value={form.location} onChange={e=>set("location",e.target.value)} placeholder="City, State" /></div>
          </div>
          <div className="section-title" style={{ marginTop:20 }}>🌾 Farm Details</div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Farm Size</label><input className="form-input" value={form.farm_size} onChange={e=>set("farm_size",e.target.value)} placeholder="e.g., 5 acres" /></div>
            <div className="form-group"><label className="form-label">Primary Crops</label><input className="form-input" value={form.primary_crops} onChange={e=>set("primary_crops",e.target.value)} placeholder="e.g., Rice, Wheat" /></div>
          </div>
          <button className="btn btn-primary w-full" type="submit" disabled={loading} style={{ marginTop:20, padding:"13px 0" }}>
            {loading ? <><div className="spinner spinner-white" /> Saving...</> : "💾 Save Changes"}
          </button>
        </form>
      </div>
    </div>
  );
}
