import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "../translations";
import { weatherApi } from "../api/weather";

const CITIES = ["Hyderabad","Mumbai","Delhi","Bengaluru","Chennai","Kolkata","Pune","Ahmedabad","Jaipur","Lucknow","Visakhapatnam","Bhopal","Nagpur","Indore","Chandigarh"];
const CHIPS = ["Hyderabad","Mumbai","Delhi","Bengaluru","Chennai"];

const ICON = (m) => {
  const s = (m||"").toLowerCase();
  if (s.includes("thunder")) return "⛈️";
  if (s.includes("drizzle")||s.includes("rain")) return "🌧️";
  if (s.includes("snow")) return "❄️";
  if (s.includes("clear")||s.includes("sunny")) return "☀️";
  if (s.includes("cloud")) return "☁️";
  if (s.includes("mist")||s.includes("haze")||s.includes("fog")) return "🌫️";
  return "🌤️";
};

/* Fallback demo weather when no API key */
const DEMO_CURRENT = {
  name:"Hyderabad", sys:{country:"IN",sunrise:1700000000}, coord:{lat:17.39,lon:78.49},
  main:{temp:32,feels_like:34,humidity:62,pressure:1012},
  wind:{speed:4.2}, visibility:8000,
  weather:[{main:"Clear",description:"clear sky"}], clouds:{all:20}
};
const DEMO_FORECAST = (() => {
  const days = ["Sunny","Partly Cloudy","Light Rain","Clear","Clouds"];
  const temps = [33,31,28,30,32];
  const list = [];
  for (let i = 1; i <= 5; i++) {
    const d = new Date(); d.setDate(d.getDate() + i); d.setHours(12,0,0,0);
    list.push({ dt:Math.floor(d.getTime()/1000), main:{temp:temps[i-1],humidity:55+i*5},
      weather:[{main:days[i-1],description:days[i-1].toLowerCase()}] });
  }
  return { list };
})();

export default function Weather() {
  const { lang } = useAuth();
  const T = useTranslation(lang);
  const [city, setCity] = useState("Hyderabad");
  const [current, setCurrent] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [tips, setTips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isDemo, setIsDemo] = useState(false);

  const locale = lang==="te"?"te-IN":lang==="hi"?"hi-IN":"en-IN";

  const parseForecast = (fc) => {
    const dailyMap = {};
    const today = new Date().toDateString();
    (fc?.list || []).forEach(item => {
      const d = new Date(item.dt * 1000);
      const key = d.toDateString();
      if (key === today) return;
      if (!dailyMap[key]) {
        dailyMap[key] = { dt:item.dt, date:d, temp:item.main.temp, desc:item.weather[0].description,
          main:item.weather[0].main, humidity:item.main.humidity, icon:ICON(item.weather[0].main) };
      }
      if (d.getHours() >= 11 && d.getHours() <= 14) {
        dailyMap[key] = { dt:item.dt, date:d, temp:item.main.temp, desc:item.weather[0].description,
          main:item.weather[0].main, humidity:item.main.humidity, icon:ICON(item.weather[0].main) };
      }
    });
    return Object.values(dailyMap).slice(0, 5);
  };

  const fetchWeather = async (c) => {
    setLoading(true); setError(null); setIsDemo(false);
    try {
      const [cur, fc] = await Promise.all([weatherApi.getByCity(c), weatherApi.getForecast(c)]);
      if (!cur || !cur.main || cur.cod === "404" || cur.cod === 404) throw new Error("No data");
      setCurrent(cur);
      setForecast(parseForecast(fc));
      setTips(weatherApi.getFarmingAdvice(cur));
    } catch {
      // Fallback to demo data
      const demo = {...DEMO_CURRENT, name:c};
      setCurrent(demo);
      setForecast(parseForecast(DEMO_FORECAST));
      setTips(weatherApi.getFarmingAdvice(demo));
      setIsDemo(true);
    }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          weatherApi.getByCoords(pos.coords.latitude, pos.coords.longitude)
            .then(d => { if (d?.name) { setCity(d.name); fetchWeather(d.name); } else fetchWeather("Hyderabad"); })
            .catch(() => fetchWeather("Hyderabad"));
        },
        () => fetchWeather("Hyderabad"),
        { timeout: 5000 }
      );
    } else fetchWeather("Hyderabad");
  }, []); // eslint-disable-line

  const handleSearch = (c) => { setCity(c); fetchWeather(c); };

  if (loading) return <div className="loading-screen"><div className="spinner spinner-lg" /><p className="text-muted">{T("loading")}</p></div>;
  if (!current) return null;

  const w = current;
  const temp = Math.round(w.main?.temp || 0);
  const feels = Math.round(w.main?.feels_like || 0);
  const mainW = w.weather?.[0]?.main || "";
  const desc = w.weather?.[0]?.description || "";

  return (
    <div className="animate-in">
      <div className="page-header">
        <div className="page-eyebrow">{T("weather").toUpperCase()}</div>
        <div className="page-title">🌤️ {T("weather_monitor")}</div>
        <div className="page-sub">{lang==="te"?"వ్యవసాయ సిఫారసులతో రియల్-టైమ్ వాతావరణ డేటా":lang==="hi"?"खेती की सिफारिशों के साथ रीयल-टाइम मौसम डेटा":"Real-time weather data with farming recommendations"}</div>
      </div>

      {isDemo && (
        <div className="card-accent mb-4" style={{display:"flex",alignItems:"center",gap:10}}>
          <span>ℹ️</span>
          <div style={{fontSize:13,color:"var(--text-secondary)"}}>
            <strong>{T("demo_mode")}:</strong> {T("demo_message")}
          </div>
        </div>
      )}

      {/* City search */}
      <div className="glass-card mb-4" style={{display:"flex",gap:14,flexWrap:"wrap",alignItems:"center"}}>
        <select className="form-input" style={{flex:1,minWidth:180}} value={city} onChange={e=>handleSearch(e.target.value)}>
          {CITIES.map(c=><option key={c}>{c}</option>)}
        </select>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          {CHIPS.map(c=><button key={c} className={`btn btn-sm ${c===city?"btn-primary":"btn-outline"}`} onClick={()=>handleSearch(c)}>{c}</button>)}
        </div>
      </div>

      {/* Current weather hero */}
      <div className="glass-card mb-4" style={{textAlign:"center",padding:"40px 24px",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",top:"-20%",left:"-10%",width:200,height:200,borderRadius:"50%",background:"rgba(22,163,74,0.06)",filter:"blur(40px)"}} />
        <div style={{position:"absolute",bottom:"-15%",right:"-5%",width:160,height:160,borderRadius:"50%",background:"rgba(245,158,11,0.05)",filter:"blur(30px)"}} />
        <div style={{position:"relative",zIndex:1}}>
          <div style={{fontSize:72,lineHeight:1,marginBottom:8}}>{ICON(mainW)}</div>
          <div style={{fontFamily:"Sora,sans-serif",fontSize:"clamp(42px,8vw,60px)",fontWeight:900,color:"var(--text)",lineHeight:1}}>{temp}°C</div>
          <div style={{fontSize:17,color:"var(--text-secondary)",textTransform:"capitalize",marginTop:6,fontWeight:500}}>{desc}</div>
          <div style={{fontSize:14,color:"var(--text-muted)",marginTop:4}}>📍 {w.name}, {w.sys?.country}</div>
        </div>
      </div>

      {/* Detail grid */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(160px,1fr))",gap:16,marginBottom:28}}>
        {[
          {label:T("feels_like"),val:`${feels}°C`,icon:"🌡️",cls:"stat-card-green"},
          {label:T("humidity"),val:`${w.main?.humidity||0}%`,icon:"💧",cls:"stat-card-blue"},
          {label:T("wind_speed"),val:`${(w.wind?.speed||0).toFixed(1)} m/s`,icon:"🌬️",cls:"stat-card-cyan"},
          {label:T("pressure"),val:`${w.main?.pressure||0} hPa`,icon:"📊",cls:"stat-card-purple"},
          {label:T("visibility"),val:`${((w.visibility||0)/1000).toFixed(1)} km`,icon:"👁️",cls:"stat-card-orange"},
          {label:T("sunrise"),val:w.sys?.sunrise?new Date(w.sys.sunrise*1000).toLocaleTimeString(locale,{hour:"2-digit",minute:"2-digit"}):"—",icon:"🌅",cls:"stat-card-pink"},
        ].map((d,i)=>(
          <div key={i} className={`stat-card ${d.cls} animate-in stagger-${i+1}`}>
            <div className="stat-label">{d.label}</div>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginTop:8}}>
              <div style={{fontFamily:"Sora,sans-serif",fontSize:20,fontWeight:800}}>{d.val}</div>
              <div style={{fontSize:24}}>{d.icon}</div>
            </div>
          </div>
        ))}
      </div>

      {/* 5-day forecast */}
      {forecast.length > 0 && (
        <>
          <div className="section-title mb-3">📅 {T("five_day_forecast")}</div>
          <div className="forecast-grid">
            {forecast.map((f,i)=>(
              <div key={i} className={`forecast-card animate-in stagger-${i+1}`}>
                <div style={{fontWeight:700,fontSize:14,color:"var(--text)"}}>{f.date.toLocaleDateString(locale,{weekday:"short"})}</div>
                <div style={{fontSize:11,color:"var(--text-muted)",marginBottom:10}}>{f.date.toLocaleDateString(locale,{day:"numeric",month:"short"})}</div>
                <div style={{fontSize:36,margin:"8px 0"}}>{f.icon}</div>
                <div style={{fontFamily:"Sora,sans-serif",fontSize:22,fontWeight:800,color:"var(--text)"}}>{Math.round(f.temp)}°C</div>
                <div style={{fontSize:11,color:"var(--text-muted)",textTransform:"capitalize",marginTop:6}}>{f.desc}</div>
                <span className="badge badge-blue" style={{marginTop:8}}>💧 {f.humidity}%</span>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Farming tips */}
      {tips.length > 0 && (
        <div className="glass-card" style={{marginTop:4}}>
          <div className="section-title">🌾 {T("farming_tips")}</div>
          <div style={{display:"grid",gap:10}}>
            {tips.map((tip,i)=>(
              <div key={i} className="card-accent">
                <div style={{fontSize:13,color:"var(--text-secondary)",lineHeight:1.7}}>{typeof tip==="object"?tip.tip:tip}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
