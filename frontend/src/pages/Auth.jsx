import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import { api } from "../api/backend";

/* ═══════ LOGIN ═══════ */
export function Login() {
  const { login: authLogin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const set = (k, v) => setForm({ ...form, [k]: v });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return toast("Please fill all fields", "warning");
    setLoading(true);
    try {
      const data = await api.login({ email: form.email, password: form.password });
      if (data.token) { authLogin(data.user, data.token); toast("Welcome back! 🌱", "success"); navigate("/dashboard"); }
      else toast(data.detail || "Login failed", "error");
    } catch (err) { toast(err.message || "Login failed", "error"); }
    finally { setLoading(false); }
  };

  return (
    <div className="auth-wrapper">
      {/* Left Panel */}
      <div className="auth-left">
        <div style={{ position:"relative", zIndex:1, textAlign:"center", maxWidth:400 }}>
          <div style={{ fontSize:48, marginBottom:16 }}>✨</div>
          <h1 style={{ fontFamily:"Sora,sans-serif", fontSize:32, fontWeight:800, marginBottom:12 }}>
            Smart Farming Starts Here
          </h1>
          <p style={{ fontSize:15, opacity:0.85, lineHeight:1.7, marginBottom:32 }}>
            AI-powered crop analysis and personalized recommendations to help you grow better, smarter, and more sustainably.
          </p>
          <div style={{ display:"flex", gap:32, justifyContent:"center" }}>
            {[
              { value: "10K", label: "Farmers" },
              { value: "50K", label: "Analyses" },
              { value: "95%", label: "Accuracy" }
            ].map((stat, i) => (
              <div key={i} style={{ textAlign:"center" }}>
                <div style={{ fontFamily:"Sora,sans-serif", fontSize:28, fontWeight:800 }}>{stat.value}</div>
                <div style={{ fontSize:13, opacity:0.7 }}>{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="auth-right">
        <div style={{ width:"100%", maxWidth:380 }}>
          <div style={{ textAlign:"center", marginBottom:28 }}>
            <div style={{ width:48, height:48, borderRadius:14, margin:"0 auto 10px", background:"linear-gradient(135deg,#16a34a,#15803d)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:22, color:"#fff", boxShadow:"0 4px 14px rgba(22,163,74,0.3)" }}>🌿</div>
            <div style={{ fontFamily:"Sora,sans-serif", fontSize:20, fontWeight:800 }}>AgriTech</div>
          </div>
          <h2 style={{ fontFamily:"Sora,sans-serif", fontSize:24, fontWeight:800, textAlign:"center", marginBottom:4 }}>Welcome Back</h2>
          <p style={{ textAlign:"center", color:"var(--text-muted)", fontSize:14, marginBottom:24 }}>Sign in to your account</p>

          <form onSubmit={submit}>
            <div className="form-group mb-3">
              <label className="form-label">Email Address *</label>
              <div style={{ position:"relative" }}>
                <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", fontSize:16, opacity:0.4 }}>✉</span>
                <input className="form-input" type="email" placeholder="you@example.com"
                  style={{ paddingLeft:38 }} value={form.email} onChange={e => set("email", e.target.value)} />
              </div>
            </div>
            <div className="form-group mb-3">
              <label className="form-label">Password *</label>
              <div style={{ position:"relative" }}>
                <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", fontSize:16, opacity:0.4 }}>🔒</span>
                <input className="form-input" type={showPw ? "text" : "password"} placeholder="••••••••"
                  style={{ paddingLeft:38, paddingRight:40 }} value={form.password} onChange={e => set("password", e.target.value)} />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  style={{ position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", fontSize:16, cursor:"pointer", opacity:0.4 }}>
                  {showPw ? "🙈" : "👁️"}
                </button>
              </div>
            </div>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20, fontSize:13 }}>
              <label style={{ display:"flex", alignItems:"center", gap:6, cursor:"pointer", color:"var(--text-secondary)" }}>
                <input type="checkbox" style={{ accentColor:"var(--primary)" }} /> Remember me
              </label>
              <span style={{ color:"var(--primary)", fontWeight:600, cursor:"pointer" }}>Forgot password?</span>
            </div>
            <button className="btn btn-primary w-full" type="submit" disabled={loading} style={{ padding:"13px 0", fontSize:15 }}>
              {loading ? <><div className="spinner spinner-white" /> Signing in...</> : "Sign In"}
            </button>
          </form>

          <div style={{ textAlign:"center", margin:"20px 0", color:"var(--text-muted)", fontSize:13 }}>Or continue with</div>
          <div style={{ display:"flex", gap:12 }}>
            <button className="btn btn-outline w-full" type="button" onClick={() => toast("Google login coming soon!", "info")}>
              <span style={{ fontSize:18 }}>G</span> Google
            </button>
            <button className="btn btn-outline w-full" type="button" onClick={() => toast("GitHub login coming soon!", "info")}>
              <span style={{ fontSize:18 }}>⌨</span> GitHub
            </button>
          </div>
          <div style={{ textAlign:"center", marginTop:20, fontSize:13, color:"var(--text-muted)" }}>
            Don't have an account? <Link to="/signup" style={{ color:"var(--primary)", fontWeight:600 }}>Sign Up</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════ SIGNUP ═══════ */
export function Signup() {
  const { login: authLogin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username:"", email:"", password:"", confirm:"" });
  const [loading, setLoading] = useState(false);
  const set = (k, v) => setForm({ ...form, [k]: v });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.username || !form.email || !form.password) return toast("Fill all fields", "warning");
    if (form.password.length < 6) return toast("Password must be 6+ characters", "warning");
    if (form.password !== form.confirm) return toast("Passwords don't match", "error");
    setLoading(true);
    try {
      const data = await api.signup({ username: form.username, email: form.email, password: form.password });
      if (data.token) { authLogin(data.user, data.token); toast("Account created! 🎉", "success"); navigate("/dashboard"); }
      else toast(data.detail || "Signup failed", "error");
    } catch (err) { toast(err.message || "Signup failed", "error"); }
    finally { setLoading(false); }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-left">
        <div style={{ position:"relative", zIndex:1, textAlign:"center", maxWidth:400 }}>
          <div style={{ fontSize:48, marginBottom:16 }}>⚡</div>
          <h1 style={{ fontFamily:"Sora,sans-serif", fontSize:28, fontWeight:800, marginBottom:12 }}>Join Our Growing Community</h1>
          <p style={{ fontSize:14, opacity:0.85, lineHeight:1.7, marginBottom:28 }}>
            Create your free account and get access to AI-powered crop analysis, weather insights, and personalized farming recommendations.
          </p>
          {["AI-powered crop disease detection","Real-time weather insights","Personalized farming recommendations","Save and track your crops"].map((t,i) => (
            <div key={i} style={{ display:"flex", alignItems:"center", gap:10, marginBottom:10, fontSize:14, opacity:0.9 }}>
              <span style={{ color:"#bbf7d0" }}>✓</span> {t}
            </div>
          ))}
        </div>
      </div>
      <div className="auth-right">
        <div style={{ width:"100%", maxWidth:380 }}>
          <div style={{ textAlign:"center", marginBottom:24 }}>
            <div style={{ width:48, height:48, borderRadius:14, margin:"0 auto 10px", background:"linear-gradient(135deg,#16a34a,#15803d)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:22, color:"#fff" }}>🌿</div>
            <div style={{ fontFamily:"Sora,sans-serif", fontSize:20, fontWeight:800 }}>AgriTech</div>
          </div>
          <h2 style={{ fontFamily:"Sora,sans-serif", fontSize:24, fontWeight:800, textAlign:"center", marginBottom:4 }}>Create Account</h2>
          <p style={{ textAlign:"center", color:"var(--text-muted)", fontSize:14, marginBottom:24 }}>Start your farming journey with AI</p>
          <form onSubmit={submit}>
            <div className="form-group mb-3">
              <label className="form-label">Username *</label>
              <input className="form-input" placeholder="Your name" value={form.username} onChange={e => set("username", e.target.value)} />
            </div>
            <div className="form-group mb-3">
              <label className="form-label">Email Address *</label>
              <div style={{ position:"relative" }}>
                <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", fontSize:16, opacity:0.4 }}>✉</span>
                <input className="form-input" type="email" placeholder="farmer@example.com" style={{ paddingLeft:38 }}
                  value={form.email} onChange={e => set("email", e.target.value)} />
              </div>
            </div>
            <div className="form-group mb-3">
              <label className="form-label">Password *</label>
              <div style={{ position:"relative" }}>
                <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", fontSize:16, opacity:0.4 }}>🔒</span>
                <input className="form-input" type="password" placeholder="Min 6 characters" style={{ paddingLeft:38 }}
                  value={form.password} onChange={e => set("password", e.target.value)} />
              </div>
            </div>
            <div className="form-group mb-3">
              <label className="form-label">Confirm Password *</label>
              <div style={{ position:"relative" }}>
                <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", fontSize:16, opacity:0.4 }}>🔒</span>
                <input className="form-input" type="password" placeholder="Repeat password" style={{ paddingLeft:38 }}
                  value={form.confirm} onChange={e => set("confirm", e.target.value)} />
              </div>
            </div>
            <button className="btn btn-primary w-full" type="submit" disabled={loading} style={{ padding:"13px 0", fontSize:15 }}>
              {loading ? <><div className="spinner spinner-white" /> Creating...</> : "Create Account"}
            </button>
          </form>
          <div style={{ textAlign:"center", marginTop:20, fontSize:13, color:"var(--text-muted)" }}>
            Already have an account? <Link to="/login" style={{ color:"var(--primary)", fontWeight:600 }}>Sign In</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
