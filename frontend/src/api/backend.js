const BASE = "http://127.0.0.1:8000";

const h = (token, isForm = false) => {
  const headers = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (!isForm) headers["Content-Type"] = "application/json";
  return headers;
};

const req = async (url, opts = {}) => {
  const res = await fetch(`${BASE}${url}`, opts);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `API Error: ${res.status}`);
  }
  return res.json();
};

export const api = {
  // AUTH
  signup: (d) => req("/signup", { method:"POST", headers:h(), body:JSON.stringify(d) }),
  login:  (d) => req("/login",  { method:"POST", headers:h(), body:JSON.stringify(d) }),

  getProfile:    (token)    => req("/me", { headers:h(token) }),
  updateProfile: (token, d) => req("/me", { method:"PUT", headers:h(token), body:JSON.stringify(d) }),

  // CROP RECOMMENDATION
  cropRecommendation: (token, d) =>
    req("/new-crop-recommendation", { method:"POST", headers:h(token), body:JSON.stringify(d) }),
  cropOptions: () => req("/crop-options"),

  // DISEASE DIAGNOSIS
  diagnoseCrop: (token, formData) =>
    req("/diagnose-crop-issue", { method:"POST", headers:h(token, true), body:formData }),

  // HISTORY
  allHistory:            (token) => req("/all-history",            { headers:h(token) }),
  diagnosisHistory:      (token) => req("/diagnosis-history",      { headers:h(token) }),
  recommendationHistory: (token) => req("/recommendation-history", { headers:h(token) }),
  userStats:             (token) => req("/user-stats",             { headers:h(token) }),

  // RESULTS
  saveResult:     (token, d)   => req("/save-result",       { method:"POST", headers:h(token), body:JSON.stringify(d) }),
  getSavedResults: (token)     => req("/get-saved-results", { headers:h(token) }),
  deleteResult:   (token, id)  => req(`/delete-result/${id}`, { method:"DELETE", headers:h(token) }),

  // ANALYTICS
  analyticsOptions: () => req("/analytics/options"),
  yieldTrend: (state, crop, from=2000, to=2017) =>
    req(`/analytics/yield-trend?state=${encodeURIComponent(state)}&crop=${encodeURIComponent(crop)}&year_from=${from}&year_to=${to}`),
  productionByState: (crop, year=2015) =>
    req(`/analytics/production-by-state?crop=${encodeURIComponent(crop)}&year=${year}`),
  cropComparison: (state, from=2010, to=2017) =>
    req(`/analytics/crop-comparison?state=${encodeURIComponent(state)}&year_from=${from}&year_to=${to}`),
  nationalTrend: (crop) =>
    req(`/analytics/national-trend?crop=${encodeURIComponent(crop)}`),

  // INFO
  modelInfo: () => req("/model-info"),
  health:    () => req("/health"),
};

export default api;
