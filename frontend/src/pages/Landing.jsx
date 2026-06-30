import React from "react";
import { useNavigate } from "react-router-dom";

const FEATURES = [
  { icon:"🔬", title:"AI Diagnosis", desc:"Upload crop images for instant disease detection with 97.82% accuracy" },
  { icon:"🌱", title:"Crop Advisory", desc:"Get personalized recommendations based on soil and climate data" },
  { icon:"🌤️", title:"Weather", desc:"Real-time weather monitoring with 5-day forecasts and farming tips" },
  { icon:"📈", title:"Analytics", desc:"50+ years of agricultural data with interactive charts and insights" },
  { icon:"💰", title:"Market Rates", desc:"Live commodity prices with auto-refresh and trend analysis" },
  { icon:"🏛️", title:"Subsidies", desc:"Government schemes and subsidies with eligibility information" },
];

const STEPS = [
  { num:"01", title:"Upload Image", desc:"Take a photo of your crop or field" },
  { num:"02", title:"AI Analysis", desc:"Our AI engine processes and diagnoses instantly" },
  { num:"03", title:"Get Results", desc:"Receive detailed treatment plans and recommendations" },
];

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div style={{ minHeight:"100vh", overflow:"hidden" }}>
      {/* Navbar */}
      <nav style={{ position:"fixed", top:0, left:0, right:0, zIndex:50, background:"rgba(255,255,255,0.8)", backdropFilter:"blur(20px)", borderBottom:"1px solid rgba(0,0,0,0.06)", display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 40px", height:64 }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:36, height:36, borderRadius:10, background:"linear-gradient(135deg,#16a34a,#15803d)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, color:"#fff" }}>🌿</div>
          <span style={{ fontFamily:"Sora,sans-serif", fontSize:18, fontWeight:800, color:"var(--text)" }}>AgriTech</span>
        </div>
        <div style={{ display:"flex", gap:8 }}>
          <button className="btn btn-ghost" onClick={() => navigate("/login")}>Sign In</button>
          <button className="btn btn-primary" onClick={() => navigate("/signup")}>Get Started</button>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", textAlign:"center", padding:"100px 20px 60px", background:"linear-gradient(180deg, #f0fdf4 0%, #fff 50%, #f0f4ef 100%)", position:"relative" }}>
        <div style={{ position:"absolute", top:"15%", left:"10%", width:300, height:300, borderRadius:"50%", background:"rgba(22,163,74,0.05)", filter:"blur(60px)" }} />
        <div style={{ position:"absolute", bottom:"20%", right:"10%", width:250, height:250, borderRadius:"50%", background:"rgba(245,158,11,0.04)", filter:"blur(50px)" }} />
        <div style={{ maxWidth:700, position:"relative", zIndex:1 }}>
          <span className="badge badge-green" style={{ marginBottom:16, display:"inline-flex", padding:"6px 16px", fontSize:12 }}>🤖 Powered by Gemini AI + ML</span>
          <h1 style={{ fontFamily:"Sora,sans-serif", fontSize:"clamp(2rem,5vw,3.5rem)", fontWeight:900, color:"var(--text)", lineHeight:1.15, marginBottom:16 }}>
            Smart Farming<br />
            <span style={{ background:"linear-gradient(135deg,#16a34a,#22c55e)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>Starts Here</span>
          </h1>
          <p style={{ fontSize:17, color:"var(--text-secondary)", lineHeight:1.7, marginBottom:32, maxWidth:550, margin:"0 auto 32px" }}>
            AI-powered crop analysis and personalized recommendations to help you grow better, smarter, and more sustainably.
          </p>
          <div style={{ display:"flex", gap:12, justifyContent:"center", flexWrap:"wrap" }}>
            <button className="btn btn-primary" onClick={() => navigate("/signup")} style={{ padding:"14px 32px", fontSize:15 }}>🚀 Get Started Free</button>
            <button className="btn btn-outline" style={{ padding:"14px 32px", fontSize:15 }}>📖 Learn More</button>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section style={{ padding:"0 40px", marginTop:-30 }}>
        <div style={{ maxWidth:900, margin:"0 auto", display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:16 }}>
          {[["10K+","Farmers"],["50K+","Analyses"],["95%","Accuracy"],["500+","Crops"]].map(([val,label],i) => (
            <div key={i} className="glass-card" style={{ textAlign:"center", padding:24 }}>
              <div style={{ fontFamily:"Sora,sans-serif", fontSize:28, fontWeight:900, color:"var(--primary)" }}>{val}</div>
              <div style={{ fontSize:13, color:"var(--text-muted)", fontWeight:600, marginTop:4 }}>{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section style={{ padding:"80px 40px" }}>
        <div style={{ maxWidth:1100, margin:"0 auto" }}>
          <div style={{ textAlign:"center", marginBottom:48 }}>
            <div className="page-eyebrow" style={{ marginBottom:8 }}>FEATURES</div>
            <h2 style={{ fontFamily:"Sora,sans-serif", fontSize:28, fontWeight:800, marginBottom:8 }}>Everything You Need</h2>
            <p style={{ color:"var(--text-muted)", fontSize:15 }}>Comprehensive tools for modern agriculture</p>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))", gap:20 }}>
            {FEATURES.map((f,i) => (
              <div key={i} className="glass-card" style={{ transition:"transform 0.3s, box-shadow 0.3s", cursor:"pointer" }}
                onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-4px)"}}
                onMouseLeave={e=>{e.currentTarget.style.transform="translateY(0)"}}>
                <div style={{ fontSize:36, marginBottom:12 }}>{f.icon}</div>
                <div style={{ fontFamily:"Sora,sans-serif", fontSize:16, fontWeight:700, marginBottom:6 }}>{f.title}</div>
                <div style={{ fontSize:13, color:"var(--text-secondary)", lineHeight:1.7 }}>{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section style={{ padding:"60px 40px 80px", background:"rgba(240,253,244,0.4)" }}>
        <div style={{ maxWidth:900, margin:"0 auto" }}>
          <div style={{ textAlign:"center", marginBottom:48 }}>
            <div className="page-eyebrow" style={{ marginBottom:8 }}>HOW IT WORKS</div>
            <h2 style={{ fontFamily:"Sora,sans-serif", fontSize:28, fontWeight:800 }}>Three Simple Steps</h2>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:28 }}>
            {STEPS.map((s,i) => (
              <div key={i} className="glass-card" style={{ textAlign:"center" }}>
                <div style={{ fontFamily:"Sora,sans-serif", fontSize:36, fontWeight:900, color:"var(--primary-200)", marginBottom:8 }}>{s.num}</div>
                <div style={{ fontFamily:"Sora,sans-serif", fontSize:16, fontWeight:700, marginBottom:6 }}>{s.title}</div>
                <div style={{ fontSize:13, color:"var(--text-secondary)", lineHeight:1.7 }}>{s.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding:"80px 40px", textAlign:"center" }}>
        <div style={{ maxWidth:600, margin:"0 auto" }}>
          <h2 style={{ fontFamily:"Sora,sans-serif", fontSize:28, fontWeight:800, marginBottom:12 }}>Ready to Transform Your Farm?</h2>
          <p style={{ fontSize:15, color:"var(--text-secondary)", lineHeight:1.7, marginBottom:28 }}>Join thousands of farmers already using AgriTech to improve crop yields and reduce losses.</p>
          <button className="btn btn-primary" onClick={() => navigate("/signup")} style={{ padding:"14px 40px", fontSize:16 }}>🌱 Start Free Today</button>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ padding:"30px 40px", borderTop:"1px solid rgba(0,0,0,0.06)", display:"flex", justifyContent:"space-between", alignItems:"center", fontSize:13, color:"var(--text-muted)" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <span style={{ fontSize:16 }}>🌿</span>
          <span style={{ fontWeight:700 }}>AgriTech</span> — Smart Agriculture Platform
        </div>
        <div>© 2024 AgriTech. Powered by Gemini AI.</div>
      </footer>
    </div>
  );
}
