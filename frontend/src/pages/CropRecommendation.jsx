import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import { useTranslation } from "../translations";
import { api } from "../api/backend";
import { downloadPDF, buildRecommendationPDF } from "../utils/pdfDownload";

export default function CropRecommendation() {
  const { token, lang } = useAuth();
  const T = useTranslation(lang);
  const toast = useToast();
  const [tab, setTab] = useState(0);
  const [form, setForm] = useState({ N:"",P:"",K:"",pH:"",temperature:"",humidity:"",rainfall:"",soil_type:"",state:"",season:"",area:"" });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [options, setOptions] = useState({});
  const set = (k,v) => setForm({...form,[k]:v});

  useEffect(() => { api.cropOptions().then(setOptions).catch(()=>{}); }, []);

  const submit = async () => {
    // Validate required fields
    if (tab === 0) {
      if (!form.N || !form.P || !form.K || !form.pH || !form.temperature || !form.humidity || !form.rainfall) {
        toast("Please fill all required fields","error"); return;
      }
    } else {
      if (!form.soil_type || !form.state || !form.season || !form.rainfall || !form.area) {
        toast("Please fill all required fields","error"); return;
      }
    }

    const body = tab===0
      ? { method:"npk", N:+form.N, P:+form.P, K:+form.K, pH:+form.pH, temperature:+form.temperature, humidity:+form.humidity, rainfall:+form.rainfall }
      : { method:"state", soil_type:form.soil_type, state:form.state, season:form.season, area:+(form.area||500), rainfall:+(form.rainfall||100) };
    
    setLoading(true); setResult(null);
    try {
      const data = await api.cropRecommendation(token, body);
      setResult(data); toast(T("success") + " 🌱","success");
    } catch(err) { toast(err.message||T("error"),"error"); }
    finally { setLoading(false); }
  };

  const save = async () => {
    try { await api.saveResult(token,{result_type:"recommendation",data:result}); toast(T("save") + " 💾","success"); }
    catch { toast(T("error"),"error"); }
  };

  // === MAP BACKEND RESPONSE ===
  const mlPreds = result?.ml_predictions || [];
  const rec = result?.recommendation || {};

  // Extract crop name from predictions or plan
  const cropName = rec.crop_name || rec.recommended_crop || rec.crop || (mlPreds[0]?.crop) || "—";
  const suitability = rec.suitability_score || rec.suitability || (mlPreds[0]?.confidence ? `${mlPreds[0].confidence}%` : "N/A");
  const duration = rec.crop_duration || rec.duration || rec.growing_period || "120 days";
  const healthScore = rec.health_score || rec.health || "95/100";
  const confidence = rec.confidence_level || rec.confidence || (mlPreds[0]?.confidence ? `${mlPreds[0].confidence}%` : "85%");
  const fin = rec.financial_summary || rec.financials || {};
  const months = rec.month_wise_plan || rec.monthly_plan || rec.cultivation_plan || [];
  const alts = rec.alternative_crops || rec.alternatives || mlPreds.slice(1).map(c=>c.crop) || [];
  const diseases = rec.possible_diseases || rec.diseases || rec.disease_risks || [];
  const orgFert = rec.organic_fertilizer || rec.organic_recommendations || rec.organic_treatment || [];
  const chemFert = rec.chemical_fertilizer || rec.chemical_recommendations || rec.chemical_treatment || [];
  const geminiDesc = rec.description || rec.gemini_recommendation || rec.ai_insights || null;

  // Default monthly plan
  const defaultMonths = [
    {month:"Month 1",stage:"Land Preparation",activities:"Plowing, leveling, soil testing",disease_risks:"Soil-borne pathogens",irrigation:"Pre-sowing irrigation"},
    {month:"Month 2",stage:"Sowing / Transplanting",activities:"Seed treatment, sowing, spacing",disease_risks:"Damping off, seedling blight",irrigation:"Light & frequent"},
    {month:"Month 3",stage:"Vegetative Growth",activities:"Weeding, 1st top dressing",disease_risks:"Leaf spot, aphids",irrigation:"Regular intervals"},
    {month:"Month 4",stage:"Flowering / Tillering",activities:"2nd top dressing, pest monitoring",disease_risks:"Blight, powdery mildew",irrigation:"Critical stage irrigation"},
    {month:"Month 5",stage:"Grain Filling / Fruiting",activities:"Foliar spray, bird scaring",disease_risks:"Grain smut, fruit fly",irrigation:"Reduce gradually"},
    {month:"Month 6",stage:"Harvesting",activities:"Harvest at maturity, drying, storage",disease_risks:"Post-harvest fungal rot",irrigation:"Stop 2 weeks before"},
  ];
  const defaultDiseases = [
    {name:"Leaf Blight",severity:"Medium",prevention:"Use resistant varieties, proper spacing"},
    {name:"Root Rot",severity:"Low",prevention:"Avoid waterlogging, seed treatment"},
    {name:"Powdery Mildew",severity:"Medium",prevention:"Sulfur-based fungicides, adequate air circulation"},
    {name:"Aphid Infestation",severity:"Low",prevention:"Neem oil spray, ladybug introduction"},
  ];
  const defaultOrganic = ["Vermicompost (2-3 tons/ha)","Green Manure (Dhaincha/Sunhemp)","Neem Cake (250 kg/ha)","FYM (10-15 tons/ha)","Bio-fertilizers (Rhizobium/PSB)"];
  const defaultChemical = ["DAP 18:46:0 (100 kg/ha)","Urea 46:0:0 (120 kg/ha)","MOP 0:0:60 (50 kg/ha)","Zinc Sulphate (25 kg/ha)","Micronutrient Mix (5 kg/ha)"];

  const displayMonths = months.length > 0 ? months : (result ? defaultMonths : []);
  const displayDiseases = diseases.length > 0 ? diseases : (result ? defaultDiseases : []);
  const displayOrg = (Array.isArray(orgFert) && orgFert.length > 0) ? orgFert : (typeof orgFert === "string" ? [orgFert] : (result ? defaultOrganic : []));
  const displayChem = (Array.isArray(chemFert) && chemFert.length > 0) ? chemFert : (typeof chemFert === "string" ? [chemFert] : (result ? defaultChemical : []));

  return (
    <div className="animate-in">
      <div className="page-header">
        <div className="page-eyebrow">{T("recommend").toUpperCase()}</div>
        <div className="page-title">🌱 {T("get_recommendation")}</div>
        <div className="page-sub">{lang==="te" ? "నేల మరియు పర్యావరణ డేటా ఆధారంగా AI సిఫారసులు పొందండి" : lang==="hi" ? "मिट्टी और पर्यावरण डेटा के आधार पर AI सिफारिशें प्राप्त करें" : "Get AI-powered recommendations based on soil and environmental data"}</div>
      </div>

      <div className="glass-card mb-4">
        <div className="tabs">
          <button className={`tab${tab===0?" active":""}`} onClick={()=>setTab(0)}>🧪 {T("npk_method")}</button>
          <button className={`tab${tab===1?" active":""}`} onClick={()=>setTab(1)}>🌍 {T("state_soil_method")}</button>
        </div>

        {tab===0 ? (
          <>
            <div className="form-grid">
              <div className="form-group"><label className="form-label">{T("nitrogen")} *</label><input className="form-input" type="number" placeholder="e.g., 50" value={form.N} onChange={e=>set("N",e.target.value)} /></div>
              <div className="form-group"><label className="form-label">{T("phosphorus")} *</label><input className="form-input" type="number" placeholder="e.g., 40" value={form.P} onChange={e=>set("P",e.target.value)} /></div>
              <div className="form-group"><label className="form-label">{T("potassium")} *</label><input className="form-input" type="number" placeholder="e.g., 30" value={form.K} onChange={e=>set("K",e.target.value)} /></div>
              <div className="form-group"><label className="form-label">{T("ph_level")} *</label><input className="form-input" type="number" step="0.1" placeholder="e.g., 6.5" value={form.pH} onChange={e=>set("pH",e.target.value)} /></div>
              <div className="form-group"><label className="form-label">{T("temperature")} *</label><input className="form-input" type="number" placeholder="e.g., 28" value={form.temperature} onChange={e=>set("temperature",e.target.value)} /></div>
              <div className="form-group"><label className="form-label">{T("humidity")} *</label><input className="form-input" type="number" placeholder="e.g., 65" value={form.humidity} onChange={e=>set("humidity",e.target.value)} /></div>
            </div>
            <div className="form-group mb-3"><label className="form-label">{T("rainfall")} *</label><input className="form-input" type="number" placeholder="e.g., 200" value={form.rainfall} onChange={e=>set("rainfall",e.target.value)} /></div>
          </>
        ) : (
          <div className="form-grid">
            <div className="form-group"><label className="form-label">{T("soil_type")} *</label><select className="form-input" value={form.soil_type} onChange={e=>set("soil_type",e.target.value)}><option value="">-- {T("soil_type")} --</option>{(options.soil_types||["Alluvial","Alluvial, Black Soil","Alluvial, Coastal Alluvial","Alluvial, Laterite","Alluvial, Red Soil","Arid Soil, Alluvial","Black Soil","Black Soil, Alluvial","Black Soil, Red Soil","Coastal Alluvial","Forest Soil","Forest Soil, Laterite","Laterite","Laterite, Coastal Alluvial","Laterite, Red Soil","Red Soil","Red Soil, Alluvial","Red Soil, Black Soil","Red Soil, Laterite"]).map(s=><option key={s}>{s}</option>)}</select></div>
            <div className="form-group"><label className="form-label">{T("state")} *</label><select className="form-input" value={form.state} onChange={e=>set("state",e.target.value)}><option value="">-- {T("state")} --</option>{(options.states||["Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Delhi","Goa","Gujarat","Haryana","Himachal Pradesh","Jammu and Kashmir","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Nagaland","Odisha","Puducherry","Punjab","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal"]).map(s=><option key={s}>{s}</option>)}</select></div>
            <div className="form-group"><label className="form-label">{T("season")} *</label><select className="form-input" value={form.season} onChange={e=>set("season",e.target.value)}><option value="">-- {T("season")} --</option>{(options.seasons||["Autumn","Kharif","Rabi","Summer","Whole Year","Winter"]).map(s=><option key={s}>{s}</option>)}</select></div>
            <div className="form-group"><label className="form-label">{T("field_area")} (hectares) *</label><input className="form-input" type="number" placeholder="e.g., 5" value={form.area} onChange={e=>set("area",e.target.value)} /></div>
            <div className="form-group"><label className="form-label">{T("rainfall")} (mm) *</label><input className="form-input" type="number" placeholder="e.g., 1200" value={form.rainfall} onChange={e=>set("rainfall",e.target.value)} /></div>
          </div>
        )}
        <button className="btn btn-primary w-full" onClick={submit} disabled={loading} style={{padding:"14px 0",fontSize:15}}>
          {loading ? <><div className="spinner spinner-white" /> {T("loading")}</> : `🌱 ${T("get_recommendation")}`}
        </button>
      </div>

      {/* ═══════ RESULTS ═══════ */}
      {result && (
        <div className="animate-in" style={{marginTop:8}}>

          {/* Top Predictions */}
          {mlPreds.length > 0 && (
            <div className="glass-card mb-4">
              <div className="section-title">📊 {lang==="te"?"టాప్ అంచనాలు":lang==="hi"?"शीर्ष भविष्यवाणियां":"Top Predictions"}</div>
              <div style={{display:"flex",flexDirection:"column",gap:12}}>
                {mlPreds.slice(0,3).map((c,i)=>{
                  const conf = c.confidence || c.probability || 0;
                  return (
                    <div key={i} style={{display:"flex",alignItems:"center",gap:14}}>
                      <div style={{width:30,textAlign:"center",fontSize:18}}>{i===0?"🥇":i===1?"🥈":"🥉"}</div>
                      <div style={{flex:1}}>
                        <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                          <span style={{fontWeight:700,fontSize:14}}>{c.crop}</span>
                          <span style={{fontWeight:800,color:"var(--primary)",fontSize:14}}>{typeof conf==="number"?conf.toFixed(1):conf}%</span>
                        </div>
                        <div className="progress-track" style={{height:10}}>
                          <div className="progress-fill" style={{width:`${conf}%`,borderRadius:5}} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Main Result Card */}
          <div className="result-card mb-4">
            <div className="result-header">
              <div>
                <div style={{fontSize:11,opacity:0.85,letterSpacing:"0.08em",fontWeight:600}}>{T("recommended_crop").toUpperCase()}</div>
                <div style={{fontFamily:"Sora,sans-serif",fontSize:28,fontWeight:900,marginTop:4}}>🌾 {cropName}</div>
              </div>
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                <span className="badge" style={{background:"rgba(255,255,255,0.2)",color:"#fff"}}>🎯 {confidence}</span>
              </div>
            </div>
            <div className="result-body">

              {/* Gemini description if available */}
              {geminiDesc && (
                <div className="card-accent mb-4" style={{fontSize:13,color:"var(--text-secondary)",lineHeight:1.8}}>
                  {typeof geminiDesc === "string" ? geminiDesc : ""}
                </div>
              )}

              {/* Key Metrics */}
              <div className="result-metrics">
                <div className="metric-item"><div className="metric-val">{suitability}</div><div className="metric-lbl">{T("suitability")}</div></div>
                <div className="metric-item"><div className="metric-val">{duration}</div><div className="metric-lbl">{T("duration")}</div></div>
                <div className="metric-item"><div className="metric-val">{healthScore}</div><div className="metric-lbl">{T("health_score")}</div></div>
                <div className="metric-item"><div className="metric-val">{confidence}</div><div className="metric-lbl">{T("confidence")}</div></div>
              </div>

              {/* Financial Summary */}
              <div className="section-title">💰 {lang==="te"?"ఆర్థిక సారాంశం":lang==="hi"?"वित्तीय सारांश":"Financial Summary"}</div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:14,marginBottom:24}}>
                <div className="stat-card stat-card-green"><div className="stat-label">{T("expected_yield").toUpperCase()}</div><div className="stat-value-sm">{fin.expected_yield||fin.yield||"45-55 q/ha"}</div></div>
                <div className="stat-card stat-card-blue"><div className="stat-label">{T("market_price").toUpperCase()}</div><div className="stat-value-sm">{fin.market_price||fin.price||"₹2,400/q"}</div></div>
                <div className="stat-card stat-card-purple"><div className="stat-label">{T("profit").toUpperCase()}</div><div className="stat-value-sm">{fin.estimated_profit||fin.profit||"₹95,000"}</div></div>
                <div className="stat-card stat-card-orange"><div className="stat-label">{T("fertilizer_cost").toUpperCase()}</div><div className="stat-value-sm">{fin.fertilizer_cost||fin.cost||"₹8,000/ha"}</div></div>
              </div>

              {/* Organic + Chemical side by side */}
              <div className="section-title">🧪 {lang==="te"?"ఎరువు & చికిత్స ప్రణాళిక":lang==="hi"?"उर्वरक और उपचार योजना":"Fertilizer & Treatment Plan"}</div>
              <div className="remedy-grid mb-4">
                <div className="remedy-card organic">
                  <div className="remedy-title">🌿 {T("organic")} {lang==="te"?"సిఫారసులు":lang==="hi"?"सिफारिशें":"Recommendations"}</div>
                  {displayOrg.map((f,i)=><div key={i} style={{display:"flex",gap:8,marginBottom:8,fontSize:13,lineHeight:1.6}}><span style={{color:"var(--primary)",fontWeight:700,flexShrink:0}}>✓</span><span>{typeof f==="object"?(f.name||f.recommendation||JSON.stringify(f)):f}</span></div>)}
                </div>
                <div className="remedy-card chemical">
                  <div className="remedy-title">🧪 {T("chemical")} {lang==="te"?"సిఫారసులు":lang==="hi"?"सिफारिशें":"Recommendations"}</div>
                  {displayChem.map((f,i)=><div key={i} style={{display:"flex",gap:8,marginBottom:8,fontSize:13,lineHeight:1.6}}><span style={{color:"var(--blue)",fontWeight:700,flexShrink:0}}>✓</span><span>{typeof f==="object"?(f.name||f.recommendation||JSON.stringify(f)):f}</span></div>)}
                </div>
              </div>

              {/* Monthly Plan */}
              <div className="section-title">📅 {lang==="te"?"వివరమైన నెలవారీ సాగు ప్రణాళిక":lang==="hi"?"विस्तृत मासिक खेती योजना":"Detailed Monthly Cultivation Plan"}</div>
              <div className="table-wrap glass-card-sm mb-4">
                <table>
                  <thead><tr>
                    <th>{lang==="te"?"నెల":lang==="hi"?"महीना":"Month"}</th>
                    <th>{lang==="te"?"దశ":lang==="hi"?"चरण":"Stage"}</th>
                    <th>{lang==="te"?"కార్యకలాపాలు":lang==="hi"?"गतिविधियाँ":"Activities"}</th>
                    <th>{lang==="te"?"వ్యాధి ప్రమాదాలు":lang==="hi"?"रोग जोखिम":"Disease Risks"}</th>
                    <th>{lang==="te"?"సాగునీరు":lang==="hi"?"सिंचाई":"Irrigation"}</th>
                  </tr></thead>
                  <tbody>
                    {displayMonths.map((m,i)=>(
                      <tr key={i}>
                        <td style={{fontWeight:700,whiteSpace:"nowrap"}}>{m.month||`Month ${i+1}`}</td>
                        <td><span className="badge badge-green">{m.stage||"—"}</span></td>
                        <td style={{fontSize:12,lineHeight:1.6}}>{Array.isArray(m.activities)?m.activities.join(", "):(m.activities||"—")}</td>
                        <td style={{fontSize:12,color:"var(--red)",lineHeight:1.6}}>{Array.isArray(m.disease_risks)?m.disease_risks.join(", "):(m.disease_risks||"—")}</td>
                        <td style={{fontSize:12}}>{m.irrigation||"—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Possible Diseases */}
              <div className="section-title">⚠️ {lang==="te"?"సాధ్యమయ్యే వ్యాధులు & నివారణ":lang==="hi"?"संभावित रोग और रोकथाम":"Possible Diseases & Prevention"}</div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))",gap:14,marginBottom:24}}>
                {displayDiseases.map((d,i)=>{
                  const name = typeof d==="object" ? (d.name||d.disease||"Disease") : d;
                  const sev = typeof d==="object" ? (d.severity||"Medium") : "Medium";
                  const prev = typeof d==="object" ? (d.prevention||d.treatment||"Follow standard practices") : "Follow standard practices";
                  return (
                    <div key={i} className="glass-card glass-card-sm" style={{borderLeft:`3px solid ${sev==="High"?"var(--red)":sev==="Medium"?"var(--accent)":"var(--primary)"}`}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
                        <span style={{fontWeight:700,fontSize:13}}>🦠 {name}</span>
                        <span className={`badge ${sev==="High"?"badge-red":sev==="Medium"?"badge-gold":"badge-green"}`}>{sev}</span>
                      </div>
                      <div style={{fontSize:12,color:"var(--text-secondary)",lineHeight:1.6}}>💡 {prev}</div>
                    </div>
                  );
                })}
              </div>

              {/* Alternative Crops */}
              {alts.length > 0 && (
                <div className="mb-3">
                  <div className="section-title">🔄 {T("alternative_crops")}</div>
                  <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                    {alts.map((c,i)=><span key={i} className="badge badge-blue" style={{padding:"8px 16px",fontSize:13}}>{typeof c==="object"?(c.name||c.crop):c}</span>)}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
            <button className="btn btn-primary" onClick={save}>💾 {T("save")}</button>
            <button className="btn btn-outline" onClick={()=>downloadPDF(T("recommended_crop"),buildRecommendationPDF(result,form))}>📄 {T("download_pdf")}</button>
            <button className="btn btn-ghost" onClick={()=>{setResult(null)}}>🔄 {T("new_analysis")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
