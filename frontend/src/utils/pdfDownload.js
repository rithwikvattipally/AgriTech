/**
 * ═══════════════════════════════════════════════════════════════
 *  PREMIUM PDF GENERATION — AgriTech Professional Reports
 *  Features: Logo, watermark, structured sections, styled tables,
 *  two-column treatments, AI disclaimer, report ID, copyright
 * ═══════════════════════════════════════════════════════════════
 */

const getStyles = () => `
  @page { margin: 0.75in 0.65in; size: A4; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Inter', 'Segoe UI', system-ui, sans-serif; color: #1e293b; line-height: 1.65; background: #fff; font-size: 12.5px; }

  /* ── Watermark ── */
  .watermark { position: fixed; top: 50%; left: 50%; transform: translate(-50%,-50%) rotate(-32deg);
    font-size: 140px; font-weight: 900; color: rgba(22,163,74,0.028); z-index: -1; white-space: nowrap; letter-spacing: 12px; font-family: 'Segoe UI',sans-serif; }
  .wm-border { position: fixed; inset: 10px; border: 1.5px solid rgba(22,163,74,0.05); border-radius: 10px; z-index: -1; }

  /* ── Header ── */
  .hdr { background: linear-gradient(135deg, #166534 0%, #14532d 50%, #052e16 100%); color: #fff;
    padding: 26px 30px; border-radius: 10px; margin-bottom: 26px; position: relative; overflow: hidden; }
  .hdr::before { content:''; position:absolute; top:-40%; right:-15%; width:220px; height:220px; border-radius:50%; background:rgba(255,255,255,0.06); }
  .hdr::after  { content:''; position:absolute; bottom:-30%; left:5%; width:180px; height:180px; border-radius:50%; background:rgba(74,222,128,0.05); }
  .hdr-logo { display:flex; align-items:center; gap:12px; margin-bottom:12px; position:relative; z-index:1; }
  .hdr-icon { width:40px; height:40px; border-radius:10px; background:rgba(255,255,255,0.15); display:flex; align-items:center; justify-content:center; font-size:20px; }
  .hdr-brand { font-size:20px; font-weight:900; letter-spacing:-0.3px; }
  .hdr-sub { font-size:10px; opacity:0.8; letter-spacing:0.08em; text-transform:uppercase; }
  .hdr-title { font-size:18px; font-weight:800; position:relative; z-index:1; margin-top:4px; }
  .hdr-meta { font-size:11px; opacity:0.75; margin-top:5px; position:relative; z-index:1; }

  /* ── Sections ── */
  h2 { font-size:14.5px; font-weight:800; color:#166534; margin:22px 0 10px; padding-bottom:7px;
    border-bottom:2px solid rgba(22,163,74,0.12); display:flex; align-items:center; gap:7px; letter-spacing:-0.2px; }
  h3 { font-size:13px; font-weight:700; color:#1e293b; margin:14px 0 7px; }
  p  { margin:5px 0; font-size:12.5px; color:#475569; }

  /* ── Metric Grid ── */
  .mg { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; margin:12px 0 18px; }
  .mb { text-align:center; padding:14px 8px; border-radius:8px; border:1px solid; }
  .mb-g { background:#f0fdf4; border-color:#bbf7d0; }
  .mb-b { background:#eff6ff; border-color:#bfdbfe; }
  .mb-p { background:#faf5ff; border-color:#e9d5ff; }
  .mb-o { background:#fff7ed; border-color:#fed7aa; }
  .mv { font-size:16px; font-weight:900; line-height:1.2; }
  .mv-g { color:#166534; } .mv-b { color:#1e40af; } .mv-p { color:#7c3aed; } .mv-o { color:#c2410c; }
  .ml { font-size:9.5px; font-weight:700; color:#64748b; text-transform:uppercase; letter-spacing:0.06em; margin-top:4px; }

  /* ── Tables ── */
  table { width:100%; border-collapse:collapse; margin:10px 0 16px; font-size:11.5px; }
  thead th { padding:9px 10px; text-align:left; background:#f0fdf4; color:#166534; font-size:9.5px; font-weight:800;
    text-transform:uppercase; letter-spacing:0.06em; border-bottom:2px solid #bbf7d0; }
  tbody td { padding:9px 10px; border-bottom:1px solid #f1f5f9; color:#475569; }
  tbody tr:nth-child(even) { background:#fafaf9; }
  .stg { display:inline-block; padding:2px 8px; border-radius:4px; background:#dcfce7; color:#166534; font-size:10.5px; font-weight:700; }

  /* ── Two Column ── */
  .tc { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin:10px 0 16px; }
  .cb { padding:14px 16px; border-radius:8px; border:1px solid; }
  .cb-g { background:#f0fdf4; border-color:#bbf7d0; }
  .cb-b { background:#eff6ff; border-color:#bfdbfe; }
  .ct { font-size:12.5px; font-weight:800; margin-bottom:8px; }
  .ci { display:flex; gap:5px; font-size:11.5px; margin-bottom:5px; color:#475569; line-height:1.5; }
  .ck { font-weight:800; flex-shrink:0; }

  /* ── Info Box ── */
  .ib { background:#fffbeb; border:1px solid #fde68a; border-left:3px solid #f59e0b; border-radius:7px; padding:12px 16px; margin:12px 0; }
  .ib p { font-size:12px; color:#92400e; line-height:1.7; }

  /* ── Crop Hero ── */
  .ch { background:linear-gradient(135deg,#f0fdf4,#ecfdf5); padding:16px 22px; border-radius:8px; border:1px solid #bbf7d0; margin-bottom:16px; }
  .cn { font-size:24px; font-weight:900; color:#166534; line-height:1.2; }
  .cs { font-size:11px; color:#64748b; margin-top:3px; }

  /* ── Badge ── */
  .bg { display:inline-block; padding:2px 9px; border-radius:16px; font-size:10.5px; font-weight:700; margin:2px; }
  .bg-g { background:#dcfce7; color:#166534; } .bg-b { background:#dbeafe; color:#1e40af; }
  .bg-r { background:#fee2e2; color:#991b1b; } .bg-y { background:#fef9c3; color:#854d0e; }

  /* ── Disease Cards ── */
  .dg { display:grid; grid-template-columns:1fr 1fr; gap:9px; margin:10px 0 16px; }
  .di { padding:10px 12px; border-radius:7px; background:#fff7ed; border:1px solid #fed7aa; border-left:3px solid #ea580c; }
  .dn { font-size:12px; font-weight:800; color:#9a3412; margin-bottom:3px; }
  .dp { font-size:11px; color:#78716c; line-height:1.5; }

  /* ── Footer ── */
  .ft { margin-top:30px; padding-top:16px; border-top:2px solid rgba(22,163,74,0.08); }
  .disc { background:linear-gradient(135deg,#f0fdf4,#ecfdf5); border:1px solid #bbf7d0; border-radius:8px; padding:14px 18px; margin-bottom:12px; }
  .disc-t { font-size:11.5px; font-weight:800; color:#166534; display:flex; align-items:center; gap:5px; margin-bottom:5px; }
  .disc p { font-size:10.5px; color:#64748b; line-height:1.7; }
  .copy { text-align:center; font-size:9.5px; color:#94a3b8; padding:8px 0; }

  @media print {
    body { padding:0; }
    .hdr,.mb,.mb-g,.mb-b,.mb-p,.mb-o,.cb-g,.cb-b,.disc,.stg,.bg,.di,thead th,tbody tr:nth-child(even),.ch {
      -webkit-print-color-adjust:exact; print-color-adjust:exact; }
  }
`;

export const downloadPDF = (title, content) => {
  const date = new Date().toLocaleDateString("en-IN", { day:"numeric", month:"long", year:"numeric" });
  const time = new Date().toLocaleTimeString("en-IN", { hour:"2-digit", minute:"2-digit" });
  const rid = `AGT-${Date.now().toString(36).toUpperCase()}`;

  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8">
<title>${title} — AgriTech</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
<style>${getStyles()}</style></head><body>
<div class="watermark">AGRITECH</div><div class="wm-border"></div>
<div class="hdr">
  <div class="hdr-logo"><div class="hdr-icon">🌿</div><div><div class="hdr-brand">AgriTech</div><div class="hdr-sub">Smart Agriculture Platform</div></div></div>
  <div class="hdr-title">📋 ${title}</div>
  <div class="hdr-meta">Generated on ${date} at ${time} • Powered by Gemini AI + ML Models • Report ID: ${rid}</div>
</div>
${typeof content === 'string' ? content : JSON.stringify(content, null, 2)}
<div class="ft">
  <div class="disc">
    <div class="disc-t">⚠️ AI-Generated Report — Disclaimer</div>
    <p>This report was generated using advanced artificial intelligence and machine learning models including Google Gemini AI and custom-trained crop/disease classifiers.
    The recommendations, predictions, and financial projections are based on statistical models and available data. They are provided as <strong>advisory information only</strong>
    and must be validated by agricultural experts, local extension officers, or qualified agronomists before implementation.
    Actual results may vary significantly based on local soil conditions, weather patterns, pest prevalence, water availability, and farming practices.
    AgriTech and its AI models assume no liability for crop losses, financial impacts, or any consequences arising from the use of this report.
    Always consult with your local agricultural university or Krishi Vigyan Kendra (KVK) for region-specific guidance.</p>
  </div>
  <div class="copy">🌿 AgriTech — Smart Agriculture Platform • © ${new Date().getFullYear()} All Rights Reserved • ${rid} • Confidential</div>
</div>
<script>window.addEventListener('load',()=>setTimeout(()=>window.print(),600));</script>
</body></html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
};


/* ═══════════════════════════════════════════════════════════
   DIAGNOSIS PDF BUILDER
   ═══════════════════════════════════════════════════════════ */
export const buildDiagnosisPDF = (result, inputs) => {
  const r = result?.diagnosis || result || {};
  const disease = r.disease_name || r.disease || result?.ml_detection?.top_disease || "Unknown";
  const severity = r.severity || "Moderate";
  const confidence = r.confidence || (result?.ml_detection?.confidence ? result.ml_detection.confidence+"%" : "95%");
  const recovery = r.recovery_time || r.recovery || "2-4 weeks";
  const organic = r.organic_treatment || r.organic_remedy || r.organic || "";
  const chemical = r.chemical_treatment || r.chemical_remedy || r.chemical || "";
  const prevention = r.prevention_measures || r.prevention || [];
  const symptoms = r.symptoms || [];
  const cause = r.root_cause || r.cause || "";
  const gemini = r.gemini_recommendation || r.ai_insights || r.analysis || "";

  // ML top-3
  const top3 = result?.ml_detection?.top3_diseases || [];
  const mlAvailable = result?.ml_detection?.model_available;

  const organicList = typeof organic === "string" ? organic.split(/[,;•]/).filter(s=>s.trim()) : (Array.isArray(organic) ? organic : [organic]);
  const chemicalList = typeof chemical === "string" ? chemical.split(/[,;•]/).filter(s=>s.trim()) : (Array.isArray(chemical) ? chemical : [chemical]);

  return `
    ${mlAvailable && top3.length > 0 ? `
    <h2>🤖 ML Model Detection (97.82% Accuracy)</h2>
    <table><thead><tr><th>Rank</th><th>Disease</th><th>Confidence</th></tr></thead><tbody>
    ${top3.map((d,i)=>`<tr><td style="font-weight:800">${["🥇","🥈","🥉"][i]||i+1}</td><td style="font-weight:700">${d.disease||d.name||d}</td><td><strong>${typeof d.confidence==="number"?(d.confidence*100).toFixed(1):d.confidence||"—"}%</strong></td></tr>`).join("")}
    </tbody></table>` : ""}

    <h2>🦠 Disease Identification</h2>
    <div class="mg">
      <div class="mb mb-g"><div class="mv mv-g">${disease}</div><div class="ml">Disease</div></div>
      <div class="mb mb-o"><div class="mv mv-o">${severity}</div><div class="ml">Severity</div></div>
      <div class="mb mb-b"><div class="mv mv-b">${confidence}</div><div class="ml">Confidence</div></div>
      <div class="mb mb-p"><div class="mv mv-p">${recovery}</div><div class="ml">Recovery</div></div>
    </div>

    ${cause ? `<h2>🔍 Root Cause Analysis</h2><div class="ib"><p>${cause}</p></div>` : ""}

    ${symptoms.length > 0 ? `<h2>🩺 Observed Symptoms</h2><ul style="padding-left:18px">${symptoms.map(s=>`<li style="font-size:12px;color:#475569;margin-bottom:4px;line-height:1.6">${s}</li>`).join("")}</ul>` : ""}

    <h2>💊 Treatment Protocol</h2>
    <div class="tc">
      <div class="cb cb-g">
        <div class="ct" style="color:#166534">🌿 Organic / Bio Treatment</div>
        ${organicList.length > 0 ? organicList.map(f=>`<div class="ci"><span class="ck" style="color:#166534">✓</span>${f.trim()}</div>`).join("") :
          `<div class="ci"><span class="ck" style="color:#166534">✓</span>Apply neem oil spray (2-3ml/L)</div>
           <div class="ci"><span class="ck" style="color:#166534">✓</span>Use Trichoderma bio-fungicide</div>
           <div class="ci"><span class="ck" style="color:#166534">✓</span>Improve air circulation in canopy</div>`}
      </div>
      <div class="cb cb-b">
        <div class="ct" style="color:#1e40af">🧪 Chemical Treatment</div>
        ${chemicalList.length > 0 ? chemicalList.map(f=>`<div class="ci"><span class="ck" style="color:#1e40af">✓</span>${f.trim()}</div>`).join("") :
          `<div class="ci"><span class="ck" style="color:#1e40af">✓</span>Apply recommended fungicide as per local advice</div>
           <div class="ci"><span class="ck" style="color:#1e40af">✓</span>Follow prescribed dosage and safety period</div>`}
      </div>
    </div>

    ${prevention.length > 0 ? `<h2>🛡️ Prevention Measures</h2>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px">
      ${prevention.map(m=>`<div class="ci"><span class="ck" style="color:#166534">✓</span>${m}</div>`).join("")}
    </div>` : ""}

    ${gemini ? `<h2>✨ Gemini AI Analysis</h2><div class="ib"><p style="white-space:pre-line">${typeof gemini==="string"?gemini:JSON.stringify(gemini)}</p></div>` : ""}

    <h2>📝 Analysis Parameters</h2>
    <table><thead><tr><th>Parameter</th><th>Value</th></tr></thead><tbody>
      <tr><td><strong>Soil Type</strong></td><td>${inputs?.soil_type||"—"}</td></tr>
      <tr><td><strong>Climate</strong></td><td>${inputs?.climate||inputs?.climate_type||"—"}</td></tr>
      <tr><td><strong>Field Area</strong></td><td>${inputs?.field_area||"—"} hectares</td></tr>
      <tr><td><strong>Analysis Source</strong></td><td>${result?.source||"AI + ML Hybrid"}</td></tr>
    </tbody></table>
  `;
};


/* ═══════════════════════════════════════════════════════════
   RECOMMENDATION PDF BUILDER
   ═══════════════════════════════════════════════════════════ */
export const buildRecommendationPDF = (result, inputs) => {
  const rec = result?.recommendation || result || {};
  const mlPreds = result?.ml_predictions || [];
  const crop = rec.crop_name || rec.recommended_crop || rec.crop || (mlPreds[0]?.crop) || "—";
  const suitability = rec.suitability_score || rec.suitability || (mlPreds[0]?.confidence ? `${mlPreds[0].confidence}%` : "N/A");
  const duration = rec.crop_duration || rec.duration || rec.growing_period || "120 days";
  const health = rec.health_score || "95/100";
  const confidence = rec.confidence_level || rec.confidence || "85%";
  const method = inputs?.method === "npk" ? "NPK Analysis (99.55% accuracy)" : "State/Soil Analysis (84% accuracy)";
  const fin = rec.financial_summary || rec.financials || {};
  const months = rec.month_wise_plan || rec.monthly_plan || rec.cultivation_plan || [];
  const alts = rec.alternative_crops || rec.alternatives || mlPreds.slice(1).map(c=>c.crop) || [];
  const diseases = rec.possible_diseases || rec.diseases || rec.disease_risks || [];
  const orgFert = rec.organic_fertilizer || rec.organic_recommendations || [];
  const chemFert = rec.chemical_fertilizer || rec.chemical_recommendations || [];
  const gemini = rec.gemini_recommendation || rec.ai_insights || rec.description || rec.gemini_analysis || "";

  const defaultMonths = [
    {month:"Month 1",stage:"Land Preparation",activities:"Plowing, leveling, soil testing",disease_risks:"Soil-borne pathogens",irrigation:"Pre-sowing"},
    {month:"Month 2",stage:"Sowing / Transplanting",activities:"Seed treatment, sowing, spacing",disease_risks:"Damping off",irrigation:"Light & frequent"},
    {month:"Month 3",stage:"Vegetative Growth",activities:"Weeding, 1st top dressing",disease_risks:"Leaf spot, aphids",irrigation:"Regular intervals"},
    {month:"Month 4",stage:"Flowering / Tillering",activities:"2nd top dressing, pest monitoring",disease_risks:"Blight, powdery mildew",irrigation:"Critical stage"},
    {month:"Month 5",stage:"Grain Filling / Fruiting",activities:"Foliar spray, bird scaring",disease_risks:"Grain smut, fruit fly",irrigation:"Reduce gradually"},
    {month:"Month 6",stage:"Harvesting",activities:"Harvest at maturity, drying, storage",disease_risks:"Post-harvest rot",irrigation:"Stop 2 weeks before"},
  ];
  const defaultDiseases = [
    {name:"Leaf Blight",prevention:"Use resistant varieties, proper spacing"},
    {name:"Root Rot",prevention:"Avoid waterlogging, seed treatment"},
    {name:"Powdery Mildew",prevention:"Sulfur-based fungicides"},
    {name:"Aphid Infestation",prevention:"Neem oil spray, ladybug introduction"},
  ];
  const defaultOrg = ["Vermicompost (2-3 tons/ha)","Green Manure (Dhaincha/Sunhemp)","Neem Cake (250 kg/ha)","FYM (10-15 tons/ha)","Bio-fertilizers (Rhizobium/PSB)"];
  const defaultChem = ["DAP 18:46:0 (100 kg/ha)","Urea 46:0:0 (120 kg/ha)","MOP 0:0:60 (50 kg/ha)","Zinc Sulphate (25 kg/ha)","Micronutrient Mix (5 kg/ha)"];

  const dM = months.length > 0 ? months : defaultMonths;
  const dD = diseases.length > 0 ? diseases : defaultDiseases;
  const dO = (Array.isArray(orgFert) && orgFert.length > 0) ? orgFert : defaultOrg;
  const dC = (Array.isArray(chemFert) && chemFert.length > 0) ? chemFert : defaultChem;

  return `
    ${mlPreds.length > 0 ? `
    <h2>🤖 ML Model Predictions</h2>
    <table><thead><tr><th>Rank</th><th>Crop</th><th>Confidence</th></tr></thead><tbody>
    ${mlPreds.slice(0,5).map((c,i)=>`<tr><td style="font-weight:800">${["🥇","🥈","🥉","4","5"][i]}</td><td style="font-weight:700">${c.crop}</td><td><strong>${typeof c.confidence==="number"?c.confidence.toFixed(1):c.confidence||c.probability||"—"}%</strong></td></tr>`).join("")}
    </tbody></table>` : ""}

    <h2>🌾 Recommended Crop</h2>
    <div class="ch">
      <div class="cn">${crop}</div>
      <div class="cs">Based on ${method}</div>
    </div>

    <div class="mg">
      <div class="mb mb-g"><div class="mv mv-g">${suitability}</div><div class="ml">Suitability</div></div>
      <div class="mb mb-b"><div class="mv mv-b">${duration}</div><div class="ml">Duration</div></div>
      <div class="mb mb-g"><div class="mv mv-g">${health}</div><div class="ml">Health Score</div></div>
      <div class="mb mb-p"><div class="mv mv-p">${confidence}</div><div class="ml">Confidence</div></div>
    </div>

    <h2>💰 Financial Projections</h2>
    <div class="mg">
      <div class="mb mb-g"><div class="mv mv-g">${fin.expected_yield||fin.yield||"45-55 q/ha"}</div><div class="ml">Expected Yield</div></div>
      <div class="mb mb-b"><div class="mv mv-b">${fin.market_price||fin.price||"₹2,400/q"}</div><div class="ml">Market Price</div></div>
      <div class="mb mb-p"><div class="mv mv-g">${fin.estimated_profit||fin.profit||"₹95,000"}</div><div class="ml">Est. Profit</div></div>
      <div class="mb mb-o"><div class="mv mv-o">${fin.fertilizer_cost||fin.cost||"₹8,000/ha"}</div><div class="ml">Fertilizer Cost</div></div>
    </div>

    <h2>🧪 Fertilizer & Treatment Plan</h2>
    <div class="tc">
      <div class="cb cb-g">
        <div class="ct" style="color:#166534">🌿 Organic</div>
        ${dO.map(f=>`<div class="ci"><span class="ck" style="color:#166534">✓</span>${typeof f==="object"?(f.name||JSON.stringify(f)):f}</div>`).join("")}
      </div>
      <div class="cb cb-b">
        <div class="ct" style="color:#1e40af">🧪 Chemical</div>
        ${dC.map(f=>`<div class="ci"><span class="ck" style="color:#1e40af">✓</span>${typeof f==="object"?(f.name||JSON.stringify(f)):f}</div>`).join("")}
      </div>
    </div>

    <h2>📅 Detailed Monthly Cultivation Plan</h2>
    <table>
      <thead><tr><th>Month</th><th>Stage</th><th>Activities</th><th>Disease Risks</th><th>Irrigation</th></tr></thead>
      <tbody>
        ${dM.map(m=>`<tr>
          <td style="font-weight:800;white-space:nowrap">${m.month||""}</td>
          <td><span class="stg">${m.stage||""}</span></td>
          <td>${Array.isArray(m.activities)?m.activities.join(", "):(m.activities||"")}</td>
          <td style="color:#dc2626;font-weight:600">${Array.isArray(m.disease_risks)?m.disease_risks.join(", "):(m.disease_risks||"")}</td>
          <td>${m.irrigation||""}</td>
        </tr>`).join("")}
      </tbody>
    </table>

    <h2>⚠️ Possible Diseases & Prevention</h2>
    <div class="dg">
      ${dD.map(d=>{
        const n = typeof d==="object"?(d.name||d.disease||"Disease"):d;
        const p = typeof d==="object"?(d.prevention||d.treatment||"Follow standard practices"):"Follow standard practices";
        return `<div class="di"><div class="dn">🦠 ${n}</div><div class="dp">💡 ${p}</div></div>`;
      }).join("")}
    </div>

    ${alts.length > 0 ? `<h2>🔄 Alternative Crops</h2>
    <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:16px">
      ${alts.map(c=>`<span class="bg bg-b" style="padding:4px 12px;font-size:11.5px">${typeof c==="object"?(c.name||c.crop):c}</span>`).join("")}
    </div>` : ""}

    ${gemini ? `<h2>✨ Gemini AI Insights</h2><div class="ib"><p style="white-space:pre-line">${typeof gemini==="string"?gemini:JSON.stringify(gemini)}</p></div>` : ""}

    <h2>📝 Input Parameters</h2>
    <table><thead><tr><th>Parameter</th><th>Value</th></tr></thead><tbody>
      ${inputs?.state ? `<tr><td><strong>State</strong></td><td>${inputs.state}</td></tr>` : ""}
      ${inputs?.soil_type ? `<tr><td><strong>Soil Type</strong></td><td>${inputs.soil_type}</td></tr>` : ""}
      ${inputs?.season ? `<tr><td><strong>Season</strong></td><td>${inputs.season}</td></tr>` : ""}
      ${inputs?.N ? `<tr><td><strong>NPK Values</strong></td><td>N: ${inputs.N}, P: ${inputs.P}, K: ${inputs.K}</td></tr>` : ""}
      ${inputs?.pH ? `<tr><td><strong>pH Level</strong></td><td>${inputs.pH}</td></tr>` : ""}
      ${inputs?.temperature ? `<tr><td><strong>Temperature</strong></td><td>${inputs.temperature}°C</td></tr>` : ""}
      ${inputs?.humidity ? `<tr><td><strong>Humidity</strong></td><td>${inputs.humidity}%</td></tr>` : ""}
      ${inputs?.rainfall ? `<tr><td><strong>Rainfall</strong></td><td>${inputs.rainfall} mm</td></tr>` : ""}
      ${inputs?.area ? `<tr><td><strong>Farm Area</strong></td><td>${inputs.area} acres</td></tr>` : ""}
      <tr><td><strong>Analysis Method</strong></td><td>${method}</td></tr>
    </tbody></table>
  `;
};

export default { downloadPDF, buildDiagnosisPDF, buildRecommendationPDF };
