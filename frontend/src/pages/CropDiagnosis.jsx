import React, { useState, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import { useTranslation } from "../translations";
import { api } from "../api/backend";
import { downloadPDF, buildDiagnosisPDF } from "../utils/pdfDownload";

const SOILS = ["Alluvial","Black","Red","Laterite","Sandy","Clay","Loamy","Saline"];
const CLIMATES = ["Tropical","Sub-tropical","Temperate","Arid","Semi-arid","Humid"];
const SOIL_DISEASES = {
  Alluvial:["Rice Blast","Wheat Rust","Bacterial Blight"], Black:["Cotton Wilt","Root Rot","Pigeon Pea Wilt"],
  Red:["Groundnut Tikka","Leaf Spot","Finger Millet Blast"], Laterite:["Tea Blister Blight","Pepper Wilt","Cashew Die-back"],
  Sandy:["Nematode Attack","Root Knot","Damping Off"], Clay:["Club Root","Waterlogging Rot","Stem Rot"],
  Loamy:["Tomato Early Blight","Fusarium Wilt","Powdery Mildew"], Saline:["Salt Burn","Chlorosis","Nutrient Deficiency"],
};

export default function CropDiagnosis() {
  const { token, lang } = useAuth();
  const T = useTranslation(lang);
  const toast = useToast();
  const fileRef = useRef(null);
  const [form, setForm] = useState({ soil_type:"", climate_type:"", field_area:"" });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [dragging, setDragging] = useState(false);
  const set = (k, v) => setForm({ ...form, [k]: v });

  const handleFile = (f) => { if(!f) return; setImage(f); setPreview(URL.createObjectURL(f)); };

  const analyze = async () => {
    if (!image) return toast(T("upload_image"), "warning");
    if (!form.soil_type || !form.climate_type || !form.field_area) return toast(T("fill_required"), "warning");
    setLoading(true); setResult(null); setProgress(0);
    const iv = setInterval(() => setProgress(p => Math.min(p + Math.random()*15, 90)), 300);
    try {
      const fd = new FormData();
      fd.append("image", image); fd.append("soil_type", form.soil_type);
      fd.append("climate_type", form.climate_type); fd.append("field_area", form.field_area);
      const data = await api.diagnoseCrop(token, fd);
      setResult(data); setProgress(100); toast(T("success") + " 🔬", "success");
    } catch (err) { toast(err.message || T("error"), "error"); }
    finally { clearInterval(iv); setLoading(false); }
  };

  const save = async () => {
    try { await api.saveResult(token, { result_type:"diagnosis", data:result }); toast(T("save") + " 💾", "success"); }
    catch { toast(T("error"), "error"); }
  };

  const reset = () => { setResult(null); setImage(null); setPreview(null); setForm({ soil_type:"", climate_type:"", field_area:"" }); setProgress(0); };
  
  // Parse result structure from backend
  const d = result?.diagnosis || {};
  const ml = result?.ml_detection || {};
  
  // Extract organic and chemical treatments separately
  // Backend Gemini may return: organic_treatment, chemical_treatment, immediate_treatment
  const organicRaw = d.organic_treatment || d.organic_remedy || d.organic || [];
  const chemicalRaw = d.chemical_treatment || d.chemical_remedy || d.chemical || [];
  const immediateRaw = d.immediate_treatment || d.treatments || [];
  
  // Convert to arrays
  const toArray = (val) => {
    if (Array.isArray(val)) return val;
    if (typeof val === "string" && val.trim()) return val.split(/[;•\n]/).filter(s=>s.trim()).map(s=>s.trim());
    return [];
  };
  
  let organic = toArray(organicRaw);
  let chemical = toArray(chemicalRaw);
  
  // If organic/chemical are empty but immediate_treatment exists, split it
  if (organic.length === 0 && chemical.length === 0 && immediateRaw.length > 0) {
    const allTreatments = toArray(immediateRaw);
    // Try to intelligently split: anything with "organic/bio/neem/compost" → organic, rest → chemical
    allTreatments.forEach(t => {
      const tl = (typeof t === "object" ? (t.method||t.name||"") : t).toLowerCase();
      if (tl.includes("organic") || tl.includes("bio") || tl.includes("neem") || tl.includes("compost") || tl.includes("mulch") || tl.includes("manure") || tl.includes("trichoderma")) {
        organic.push(t);
      } else {
        chemical.push(t);
      }
    });
    // If still all in one bucket, split evenly
    if (organic.length === 0 && chemical.length > 0) {
      const mid = Math.ceil(chemical.length / 2);
      organic = chemical.splice(0, mid);
    }
  }

  const prevention = d.preventive_measures || d.prevention_measures || d.prevention || [];
  const symptoms = d.symptoms || [];

  return (
    <div className="animate-in">
      <div className="page-header">
        <div className="page-eyebrow">{T("diagnose").toUpperCase()}</div>
        <div className="page-title">🔬 {T("diagnose")}</div>
        <div className="page-sub">{lang==="te"?"AI ఆధారిత వ్యాధి గుర్తింపు & చికిత్స కోసం పంట చిత్రాలను అప్‌లోడ్ చేయండి":lang==="hi"?"AI-संचालित रोग पहचान और उपचार के लिए फसल चित्र अपलोड करें":"Upload crop images for AI-powered disease detection & treatment"}</div>
      </div>

      <div className="glass-card mb-4">
        {!preview ? (
          <div className={`upload-zone${dragging?" dragging":""}`} onClick={() => fileRef.current?.click()}
            onDragOver={e=>{e.preventDefault();setDragging(true)}} onDragLeave={()=>setDragging(false)}
            onDrop={e=>{e.preventDefault();setDragging(false);handleFile(e.dataTransfer.files[0])}}>
            <div className="upload-icon">📸</div>
            <div className="upload-text">{T("drag_drop")}</div>
            <div className="upload-sub">{T("supported_formats")}</div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={e=>handleFile(e.target.files[0])} />
          </div>
        ) : (
          <div style={{ textAlign:"center", position:"relative", marginBottom:16 }}>
            <img src={preview} alt="preview" style={{ maxHeight:240, borderRadius:"var(--radius)", objectFit:"cover", border:"2px solid var(--primary-100)" }} />
            <button className="btn btn-danger btn-sm" onClick={()=>{setImage(null);setPreview(null)}}
              style={{ position:"absolute", top:8, right:8 }}>✕</button>
          </div>
        )}
        <div className="form-grid-3">
          <div className="form-group">
            <label className="form-label">{T("soil_type")} *</label>
            <select className="form-input" value={form.soil_type} onChange={e=>set("soil_type",e.target.value)}>
              <option value="">-- {T("soil_type")} --</option>
              {SOILS.map(s=><option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">{T("climate")} *</label>
            <select className="form-input" value={form.climate_type} onChange={e=>set("climate_type",e.target.value)}>
              <option value="">-- {T("climate")} --</option>
              {CLIMATES.map(c=><option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">{T("field_area")} *</label>
            <input className="form-input" type="number" placeholder="e.g., 5000" value={form.field_area} onChange={e=>set("field_area",e.target.value)} />
          </div>
        </div>
        {form.soil_type && SOIL_DISEASES[form.soil_type] && (
          <div style={{ marginBottom:14 }}>
            <div style={{ fontSize:12, color:"var(--text-muted)", marginBottom:6 }}>⚠️ {lang==="te"?`${form.soil_type} నేలలో సాధారణ వ్యాధులు:`:lang==="hi"?`${form.soil_type} मिट्टी में सामान्य रोग:`:`Common diseases in ${form.soil_type} soil:`}</div>
            <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
              {SOIL_DISEASES[form.soil_type].map((dd,i)=><span key={i} className="badge badge-gold">{dd}</span>)}
            </div>
          </div>
        )}
        {loading && <div style={{ marginBottom:14 }}><div className="progress-track"><div className="progress-fill" style={{ width:`${progress}%` }} /></div><div style={{ fontSize:12, color:"var(--text-muted)", textAlign:"center", marginTop:6 }}>{T("analyzing")} {Math.round(progress)}%</div></div>}
        <button className="btn btn-primary w-full" disabled={loading} onClick={analyze} style={{ padding:"14px 0", fontSize:15 }}>
          {loading ? <><div className="spinner spinner-white" /> {T("analyzing")}</> : `🔬 ${T("analyze")}`}
        </button>
      </div>

      {/* ═══════ RESULTS ═══════ */}
      {result && (
        <div className="animate-in">
          {ml.model_available && (ml.top3_diseases||[]).length > 0 && (
            <div className="glass-card mb-4" style={{borderLeft:"3px solid var(--primary)"}}>
              <div className="section-title">📊 {lang==="te"?"వ్యాధి గుర్తింపు":lang==="hi"?"रोग पहचान":"Disease Detection"}</div>
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {(ml.top3_diseases||[]).map((dd,i)=>{
                  const conf = dd.confidence || 0;
                  return (
                    <div key={i} style={{display:"flex",alignItems:"center",gap:14}}>
                      <div style={{width:28,textAlign:"center",fontSize:18}}>{i===0?"🥇":i===1?"🥈":"🥉"}</div>
                      <div style={{flex:1}}>
                        <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                          <span style={{fontWeight:700,fontSize:13}}>{(dd.disease||"").replace(/_/g," ")}</span>
                          <span style={{fontWeight:800,color:"var(--primary)",fontSize:13}}>{typeof conf==="number"?conf.toFixed(1):conf}%</span>
                        </div>
                        <div className="progress-track" style={{height:8}}>
                          <div className="progress-fill" style={{width:`${typeof conf==="number"?conf:parseFloat(conf)||0}%`,borderRadius:4}} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="result-card mb-4">
            <div className="result-header">
              <div>
                <div style={{ fontSize:20, fontWeight:700 }}>🦠 {d.disease_name || ml.top_disease || "Unknown"}</div>
                {d.scientific_name && <div style={{ fontSize:13, opacity:0.85, marginTop:2 }}><em>{d.scientific_name}</em></div>}
              </div>
              <div style={{ display:"flex", gap:8 }}>
                <span className="badge" style={{ background:"rgba(255,255,255,0.2)", color:"#fff" }}>{d.severity || "Medium"}</span>
              </div>
            </div>
            <div className="result-body">
              <div className="result-metrics">
                <div className="metric-item"><div className="metric-val">{d.severity||"—"}</div><div className="metric-lbl">{T("severity")}</div></div>
                <div className="metric-item"><div className="metric-val">{ml.model_available ? `${ml.confidence||0}%` : (d.confidence_level||"—")}</div><div className="metric-lbl">{T("confidence")}</div></div>
                <div className="metric-item"><div className="metric-val metric-val-sm">{(d.recovery_timeline||d.recovery_time||"—").split(/[,;.]/)[0]}</div><div className="metric-lbl">{lang==="te"?"రికవరీ":lang==="hi"?"रिकवरी":"Recovery"}</div></div>
                <div className="metric-item"><div className="metric-val metric-val-sm" style={{ color:"var(--red)" }}>{(d.yield_loss_estimate||d.yield_loss||"—").match(/\d+[-–]?\d*%/)?.[0] || (d.yield_loss_estimate||d.yield_loss||"—").split(/[,;.]/)[0]}</div><div className="metric-lbl">{lang==="te"?"దిగుబడి నష్టం":lang==="hi"?"उपज हानि":"Yield Loss"}</div></div>
              </div>

              {d.root_cause && <div className="card-accent mb-3"><div style={{ fontSize:12, fontWeight:700, color:"var(--accent)", textTransform:"uppercase", marginBottom:6 }}>{T("root_cause")}</div><div style={{ fontSize:13, color:"var(--text-secondary)", lineHeight:1.7 }}>{d.root_cause}</div></div>}
              
              {symptoms.length > 0 && <div className="mb-3"><div className="section-title">🩺 {T("symptoms")}</div>{symptoms.map((s,i)=><div key={i} style={{ display:"flex", gap:8, marginBottom:5, fontSize:13, color:"var(--text-secondary)" }}><span style={{ color:"var(--red)" }}>•</span>{s}</div>)}</div>}
              
              <div className="section-title">💊 {T("treatment")}</div>
              <div className="remedy-grid mb-3">
                <div className="remedy-card organic">
                  <div className="remedy-title">🌿 {T("organic")} {lang==="te"?"చికిత్స":lang==="hi"?"उपचार":"Remedies"}</div>
                  {organic.length > 0 ? organic.map((t,i)=><div key={i} style={{ display:"flex", gap:8, marginBottom:6, fontSize:13, lineHeight:1.6 }}><span style={{ color:"var(--primary)", fontWeight:700, flexShrink:0 }}>✓</span><div>{typeof t==="object"?`${t.method||t.name||""} ${t.dosage?`— ${t.dosage}`:""}`:t}</div></div>) : <div style={{ fontSize:13, color:"var(--text-muted)" }}>{lang==="te"?"డేటా అందుబాటులో లేదు":lang==="hi"?"डेटा उपलब्ध नहीं":"No data available"}</div>}
                </div>
                <div className="remedy-card chemical">
                  <div className="remedy-title">🧪 {T("chemical")} {lang==="te"?"చికిత్స":lang==="hi"?"उपचार":"Remedies"}</div>
                  {chemical.length > 0 ? chemical.map((t,i)=><div key={i} style={{ display:"flex", gap:8, marginBottom:6, fontSize:13, lineHeight:1.6 }}><span style={{ color:"var(--blue)", fontWeight:700, flexShrink:0 }}>✓</span><div>{typeof t==="object"?`${t.method||t.name||""} ${t.dosage?`— ${t.dosage}`:""}`:t}</div></div>) : <div style={{ fontSize:13, color:"var(--text-muted)" }}>{lang==="te"?"డేటా అందుబాటులో లేదు":lang==="hi"?"డేటా उपलब्ध नहीं":"No data available"}</div>}
                </div>
              </div>

              {prevention.length > 0 && <div className="mb-3"><div className="section-title">🛡️ {T("prevention")}</div><div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>{prevention.map((m,i)=><span key={i} className="badge badge-blue" style={{ padding:"6px 12px" }}>{m}</span>)}</div></div>}
            </div>
          </div>

          {/* Expert Analysis */}
          <div className="glass-card mb-4">
            <div className="section-title">✨ {lang==="te"?"నిపుణుల విశ్లేషణ":lang==="hi"?"विशेषज्ञ विश्लेषण":"Expert Analysis"}</div>
            <p style={{ fontSize:13, color:"var(--text-secondary)", lineHeight:1.7, whiteSpace:"pre-line" }}>
              {d.additional_notes || d.ai_insights || `${lang==="te"?"విశ్లేషణ ఆధారంగా":lang==="hi"?"विश्लेषण के आधार पर":"Based on analysis,"} ${d.disease_name||ml.top_disease||"the detected disease"} ${lang==="te"?`${form.soil_type} నేలలో ${form.climate_type} వాతావరణంలో శ్రద్ధ అవసరం.`:lang==="hi"?`${form.soil_type} मिट्टी में ${form.climate_type} जलवायु में ध्यान देने की आवश्यकता है।`:`in ${form.soil_type} soil with ${form.climate_type} climate requires attention.`} ${d.recovery_timeline?`${lang==="te"?"రికవరీ":lang==="hi"?"रिकवरी":"Recovery"}: ${d.recovery_timeline}.`:""}`}
            </p>
          </div>

          <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
            <button className="btn btn-primary" onClick={save}>💾 {T("save")}</button>
            <button className="btn btn-outline" onClick={()=>downloadPDF(T("diagnose"),buildDiagnosisPDF(result,form))}>📄 {T("download_pdf")}</button>
            <button className="btn btn-ghost" onClick={reset}>🔄 {T("new_analysis")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
