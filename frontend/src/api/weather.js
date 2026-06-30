// Get free API key from: https://openweathermap.org/api
const WEATHER_KEY = process.env.REACT_APP_WEATHER_KEY || "";
const BASE = "https://api.openweathermap.org/data/2.5";

export const weatherApi = {
  getByCity: async (city) => {
    // Don't append ,IN for Hyderabad as it can resolve to wrong city
    // Use more specific query with state for Indian cities
    const CITY_MAP = {
      "Hyderabad": "Hyderabad,Telangana,IN",
      "Mumbai": "Mumbai,Maharashtra,IN",
      "Delhi": "New Delhi,Delhi,IN",
      "Bengaluru": "Bengaluru,Karnataka,IN",
      "Chennai": "Chennai,Tamil Nadu,IN",
      "Kolkata": "Kolkata,West Bengal,IN",
      "Pune": "Pune,Maharashtra,IN",
      "Ahmedabad": "Ahmedabad,Gujarat,IN",
      "Jaipur": "Jaipur,Rajasthan,IN",
      "Lucknow": "Lucknow,Uttar Pradesh,IN",
      "Visakhapatnam": "Visakhapatnam,Andhra Pradesh,IN",
      "Bhopal": "Bhopal,Madhya Pradesh,IN",
      "Nagpur": "Nagpur,Maharashtra,IN",
      "Indore": "Indore,Madhya Pradesh,IN",
      "Chandigarh": "Chandigarh,IN",
    };
    const q = CITY_MAP[city] || `${city},IN`;
    const res = await fetch(
      `${BASE}/weather?q=${encodeURIComponent(q)}&appid=${WEATHER_KEY}&units=metric`
    );
    return res.json();
  },

  getByCoords: async (lat, lon) => {
    const res = await fetch(
      `${BASE}/weather?lat=${lat}&lon=${lon}&appid=${WEATHER_KEY}&units=metric`
    );
    return res.json();
  },

  getForecast: async (city) => {
    const CITY_MAP = {
      "Hyderabad": "Hyderabad,Telangana,IN",
      "Mumbai": "Mumbai,Maharashtra,IN",
      "Delhi": "New Delhi,Delhi,IN",
      "Bengaluru": "Bengaluru,Karnataka,IN",
      "Chennai": "Chennai,Tamil Nadu,IN",
    };
    const q = CITY_MAP[city] || `${city},IN`;
    const res = await fetch(
      `${BASE}/forecast?q=${encodeURIComponent(q)}&appid=${WEATHER_KEY}&units=metric&cnt=40`
    );
    return res.json();
  },

  // Farming advice based on weather conditions
  getFarmingAdvice: (weather) => {
    if (!weather?.main || !weather?.weather?.[0]) return ["✅ Weather data unavailable"];
    const { temp, humidity } = weather.main;
    const desc = weather.weather[0].main;
    const advice = [];

    if (temp > 35) advice.push("🌡️ High heat — irrigate crops in early morning or evening only");
    if (temp < 15) advice.push("❄️ Cold weather — protect sensitive seedlings with mulching");
    if (humidity > 80) advice.push("💧 High humidity — watch for fungal diseases, improve air circulation");
    if (humidity < 30) advice.push("🏜️ Low humidity — increase irrigation frequency");
    if (desc === "Rain") advice.push("🌧️ Rain expected — delay pesticide application by 24 hours");
    if (desc === "Drizzle") advice.push("🌦️ Light drizzle — good for transplanting seedlings");
    if (desc === "Clear" && temp > 28) advice.push("☀️ Good day for harvesting and drying crops");
    if (desc === "Clouds") advice.push("☁️ Overcast — suitable for spraying and field operations");
    if (desc === "Thunderstorm") advice.push("⚡ Storm warning — secure equipment and cover harvested crops");
    if (temp >= 25 && temp <= 32 && humidity >= 40 && humidity <= 70) advice.push("🌿 Optimal conditions for most crops today");

    if (advice.length === 0) advice.push("✅ Weather conditions are favorable for farming today");
    return advice;
  }
};