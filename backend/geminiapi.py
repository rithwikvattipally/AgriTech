"""
AgriTech — Gemini AI Integration
=================================
Uses Google Gemini API for:
  1. Disease diagnosis — Generates detailed treatment plan from crop image
  2. Crop recommendation — Generates cultivation plan for ML-recommended crop
  3. Analytics insight — Generates trend analysis for ICRISAT data
  4. Weather advice — Generates farming tips based on current weather

Note: Gemini does NOT recommend the crop. ML models decide the crop.
      Gemini only generates the detailed plan/description for the ML result.
"""

import os, json, base64
import google.generativeai as genai
from pathlib import Path

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "your-gemini-api-key")
genai.configure(api_key=GEMINI_API_KEY)
model = genai.GenerativeModel("models/gemini-2.5-flash")


def _parse_json(text: str) -> dict:
    """Extract and parse JSON from Gemini response text."""
    try:
        text = text.replace("```json", "").replace("```", "").strip()
        start = text.index("{")
        end   = text.rindex("}") + 1
        return json.loads(text[start:end])
    except Exception as e:
        print("JSON parse error:", e)
        return {"raw_response": text}


# ── DISEASE DIAGNOSIS ─────────────────────────────────────────

def diagnose_with_gemini(image_path: str, soil_type: str, climate: str,
                          field_area: str, ml_disease: str = None,
                          ml_confidence: float = 0.0):
    """
    Analyze crop image and generate treatment plan.
    If ML detected a disease, Gemini confirms and adds detailed treatment.
    If ML is unavailable, Gemini analyses the image directly.
    """
    try:
        image_data = Path(image_path).read_bytes()
        ext  = Path(image_path).suffix.lower().replace(".", "")
        mime = f"image/{'jpeg' if ext in ['jpg','jpeg'] else ext}"

        if ml_disease and ml_confidence >= 0.70:
            prompt = f"""
You are an expert plant disease diagnostic AI.

ML model detected: {ml_disease} (confidence: {ml_confidence*100:.1f}%)
Farm details — Soil: {soil_type}, Climate: {climate}, Area: {field_area} sq ft

Confirm from the image and give complete treatment plan.
Return ONLY valid JSON:
{{
  "status": "success",
  "disease_name": "exact disease name",
  "severity": "Low | Medium | High",
  "confidence_level": "high | medium | low",
  "root_cause": "explanation",
  "symptoms": ["symptom 1", "symptom 2", "symptom 3"],
  "organic_treatment": ["organic remedy 1", "organic remedy 2", "organic remedy 3"],
  "chemical_treatment": ["chemical remedy 1", "chemical remedy 2", "chemical remedy 3"],
  "preventive_measures": ["measure 1", "measure 2", "measure 3"],
  "recovery_timeline": "X days/weeks",
  "yield_loss_estimate": "X%",
  "additional_notes": "expert advice"
}}
"""
        else:
            prompt = f"""
You are an expert plant disease diagnostic AI.

Analyze this crop image carefully.
Farm details — Soil: {soil_type}, Climate: {climate}, Area: {field_area} sq ft

Identify any disease, pest attack, or nutrient deficiency.
Return ONLY valid JSON:
{{
  "status": "success",
  "disease_name": "exact disease/pest/deficiency name",
  "severity": "Low | Medium | High",
  "confidence_level": "high | medium | low",
  "root_cause": "explanation of why this happened",
  "symptoms": ["symptom 1", "symptom 2", "symptom 3"],
  "organic_treatment": ["organic remedy 1", "organic remedy 2", "organic remedy 3"],
  "chemical_treatment": ["chemical remedy 1", "chemical remedy 2", "chemical remedy 3"],
  "preventive_measures": ["measure 1", "measure 2", "measure 3"],
  "recovery_timeline": "X days/weeks",
  "yield_loss_estimate": "X% if untreated",
  "additional_notes": "expert agronomic advice"
}}
"""

        image_part = {"mime_type": mime, "data": base64.b64encode(image_data).decode()}
        response   = model.generate_content([prompt, image_part])
        result     = _parse_json(response.text)

        if "disease_name" not in result:
            return {
                "status"             : "success",
                "disease_name"       : "Analysis Complete",
                "severity"           : "See details",
                "confidence_level"   : "medium",
                "root_cause"         : response.text,
                "symptoms"           : [],
                "organic_treatment"  : [],
                "chemical_treatment" : [],
                "preventive_measures": [],
                "recovery_timeline"  : "Consult local agronomist",
                "yield_loss_estimate": "Unknown",
                "additional_notes"   : ""
            }
        return result

    except Exception as e:
        print(f"Gemini diagnose error: {e}")
        return {
            "status"             : "error",
            "disease_name"       : "Analysis failed",
            "severity"           : "Unknown",
            "confidence_level"   : "low",
            "root_cause"         : str(e),
            "symptoms"           : [],
            "organic_treatment"  : [],
            "chemical_treatment" : [],
            "preventive_measures": [],
            "recovery_timeline"  : "Please try again",
            "yield_loss_estimate": "Unknown",
            "additional_notes"   : "API error occurred"
        }


# ── CROP RECOMMENDATION PLAN ─────────────────────────────────

def get_crop_plan_from_gemini(crop_name: str, soil_type: str, state: str,
                               season: str, area: float, rainfall: float):
    """
    Generate a detailed cultivation plan for the ML-recommended crop.
    Gemini does NOT choose the crop — it only creates the plan.
    """
    try:
        prompt = f"""
You are an expert Indian agricultural advisor.

The recommended crop is: {crop_name}
Farm details — Soil: {soil_type}, State: {state}, Season: {season},
Area: {area} sq ft, Rainfall: {rainfall} mm

Generate a COMPLETE farming plan for {crop_name} for this farm.
Return ONLY valid JSON:
{{
  "status": "success",
  "crop_name": "{crop_name}",
  "description": "2-3 sentence explanation of why this crop suits this farm",
  "suitability_score": "85/100",
  "crop_duration": "X months",
  "health_score": "90/100",
  "month_wise_plan": [
    {{
      "month": "Month 1",
      "stage": "Growth stage name",
      "activities": ["activity 1", "activity 2"],
      "disease_risks": ["risk 1", "risk 2"],
      "irrigation": "water requirement details"
    }}
  ],
  "financial_summary": {{
    "expected_yield": "X quintals/hectare",
    "market_price": "₹X/quintal",
    "estimated_profit": "₹X per season",
    "fertilizer_cost": "₹X/hectare"
  }},
  "possible_diseases": [
    {{"name": "disease name", "severity": "Low|Medium|High", "prevention": "prevention method"}}
  ],
  "organic_fertilizer": ["organic fertilizer 1", "organic fertilizer 2"],
  "chemical_fertilizer": ["chemical fertilizer 1", "chemical fertilizer 2"],
  "alternative_crops": ["crop 2", "crop 3"]
}}
"""
        response = model.generate_content(prompt)
        result   = _parse_json(response.text)

        # Ensure crop_name is always set to ML's recommendation
        result["crop_name"] = crop_name

        return result

    except Exception as e:
        print(f"Gemini plan error: {e}")
        return {
            "status"           : "error",
            "crop_name"        : crop_name,
            "description"      : f"Unable to generate plan: {str(e)}",
            "suitability_score": "N/A",
            "crop_duration"    : "N/A",
            "health_score"     : "N/A",
            "month_wise_plan"  : [],
            "financial_summary": {},
            "possible_diseases": [],
            "organic_fertilizer": [],
            "chemical_fertilizer": [],
            "alternative_crops": []
        }


# ── ANALYTICS INSIGHT ─────────────────────────────────────────

def get_analytics_insight(state: str, crop: str,
                           year_from: int, year_to: int, metric: str):
    """Generate natural language insight for ICRISAT agricultural data."""
    try:
        prompt = f"""
Indian agricultural data — {state}, crop: {crop}, period: {year_from}-{year_to}.
Metric: {metric}

Write 3-4 sentences explaining the trend and what farmers should know.
Keep it simple and farmer-friendly. Plain text only.
"""
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as e:
        return f"Analytics insight unavailable: {str(e)}"


# ── WEATHER ADVICE ────────────────────────────────────────────

def get_weather_farming_advice(temperature: float, humidity: float,
                                rainfall: float, location: str):
    """Generate farming tips based on current weather conditions."""
    try:
        prompt = f"""
Current weather in {location}:
Temperature: {temperature}C, Humidity: {humidity}%, Rainfall: {rainfall}mm

Give 3 specific farming tips for today.
Return ONLY valid JSON:
{{"tips": ["tip 1", "tip 2", "tip 3"], "alert": "weather alert or null"}}
"""
        response = model.generate_content(prompt)
        result   = _parse_json(response.text)
        if "tips" not in result:
            return {"tips": [response.text], "alert": None}
        return result
    except Exception as e:
        return {"tips": [f"Weather advice unavailable: {str(e)}"], "alert": None}