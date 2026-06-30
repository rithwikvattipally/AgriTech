from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from jose import jwt, JWTError
from datetime import datetime, timedelta
from typing import Optional
from pathlib import Path
from dotenv import load_dotenv
import os, shutil, uuid, bcrypt as bcrypt_lib

load_dotenv()

import database as db
import geminiapi as gemini
import ml_models as ml
import analytics

# ── CONFIG ────────────────────────────────────────────────────
SECRET_KEY         = os.getenv("SECRET_KEY", "agritech-secret-key-change-this")
ALGORITHM          = "HS256"
TOKEN_EXPIRE_HOURS = 24 * 7
UPLOAD_DIR         = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)
DATA_DIR           = Path("data")
DATA_DIR.mkdir(exist_ok=True)

# Copy ICRISAT dataset to data dir if present at root
for src in [Path("ICRISAT-District Level Data.csv"),
            Path("../ICRISAT-District Level Data.csv")]:
    dst = DATA_DIR / "icrisat.csv"
    if src.exists() and not dst.exists():
        shutil.copy(src, dst)
        break

# ── APP ───────────────────────────────────────────────────────
app = FastAPI(
    title       = "AgriTech API",
    description = "AI-powered crop diagnosis & recommendation — a smart way for agriculture",
    version     = "2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins     = ["http://localhost:3000", "http://localhost:8000", "*"],
    allow_credentials = True,
    allow_methods     = ["*"],
    allow_headers     = ["*"],
)

app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

security = HTTPBearer()


# ── SCHEMAS ───────────────────────────────────────────────────

class SignupRequest(BaseModel):
    username: str
    email   : str
    password: str

class LoginRequest(BaseModel):
    email   : str
    password: str

class CropRecommendationRequest(BaseModel):
    # Frontend sends method field to indicate NPK vs State/Soil path
    method     : Optional[str]   = "npk"
    # Model A — NPK path (99.55% accuracy, 22 crops)
    N          : Optional[float] = None
    P          : Optional[float] = None
    K          : Optional[float] = None
    pH         : Optional[float] = None
    temperature: Optional[float] = None
    humidity   : Optional[float] = None
    # Model B — State/Soil path (83.14% accuracy, 52 crops)
    soil_type  : Optional[str]   = None
    state      : Optional[str]   = None
    season     : Optional[str]   = None
    # Shared
    area       : Optional[float] = 500.0
    rainfall   : Optional[float] = 100.0

class SaveResultRequest(BaseModel):
    result_type: str
    data       : dict

class UpdateProfileRequest(BaseModel):
    farm_name: Optional[str] = ""
    location : Optional[str] = ""
    farm_size: Optional[str] = ""


# ── AUTH HELPERS ──────────────────────────────────────────────

def hash_password(password: str) -> str:
    salt   = bcrypt_lib.gensalt()
    hashed = bcrypt_lib.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt_lib.checkpw(
            plain.encode("utf-8"),
            hashed.encode("utf-8")
        )
    except Exception:
        return False

def create_token(user_id: str, username: str) -> str:
    payload = {
        "sub"     : user_id,
        "username": username,
        "exp"     : datetime.utcnow() + timedelta(hours=TOKEN_EXPIRE_HOURS)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    try:
        payload = jwt.decode(
            credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM]
        )
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        return {"user_id": user_id, "username": payload.get("username")}
    except JWTError:
        raise HTTPException(status_code=401, detail="Token expired or invalid")


# ══════════════════════════════════════════════════════════════
#  AUTH
# ══════════════════════════════════════════════════════════════

@app.post("/signup", tags=["Auth"])
def signup(req: SignupRequest):
    if db.get_user_by_email(req.email):
        raise HTTPException(status_code=400, detail="Email already registered")
    if db.get_user_by_username(req.username):
        raise HTTPException(status_code=400, detail="Username already taken")
    hashed  = hash_password(req.password)
    user_id = db.create_user(req.username, req.email, hashed)
    token   = create_token(user_id, req.username)
    return {
        "message": "Account created successfully",
        "token"  : token,
        "user"   : {"id": user_id, "username": req.username, "email": req.email}
    }


@app.post("/login", tags=["Auth"])
def login(req: LoginRequest):
    user = db.get_user_by_email(req.email)
    if not user or not verify_password(req.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    user_id = str(user["_id"])
    token   = create_token(user_id, user["username"])
    return {
        "message": "Login successful",
        "token"  : token,
        "user"   : {"id": user_id, "username": user["username"], "email": user["email"]}
    }


@app.get("/me", tags=["Auth"])
def get_profile(current_user=Depends(get_current_user)):
    user = db.get_user_by_id(current_user["user_id"])
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {
        "id"        : str(user["_id"]),
        "username"  : user["username"],
        "email"     : user["email"],
        "profile"   : user.get("profile", {}),
        "created_at": user["created_at"].isoformat()
    }


@app.put("/me", tags=["Auth"])
def update_profile(req: UpdateProfileRequest, current_user=Depends(get_current_user)):
    db.update_profile(current_user["user_id"], {
        "farm_name": req.farm_name,
        "location" : req.location,
        "farm_size": req.farm_size
    })
    return {"message": "Profile updated successfully"}


# ══════════════════════════════════════════════════════════════
#  CROP DISEASE DIAGNOSIS
# ══════════════════════════════════════════════════════════════

@app.post("/diagnose-crop-issue", tags=["Diagnosis"])
async def diagnose_crop_issue(
    image       : UploadFile = File(...),
    soil_type   : str        = Form(...),
    climate_type: str        = Form(...),
    field_area  : str        = Form(...),
    current_user             = Depends(get_current_user)
):
    # Save uploaded image
    ext        = Path(image.filename).suffix or ".jpg"
    filename   = f"{uuid.uuid4()}{ext}"
    image_path = UPLOAD_DIR / filename
    with open(image_path, "wb") as f:
        shutil.copyfileobj(image.file, f)

    # Step 1 — ML prediction (ResNet50 + RandomForest, 97.82% accuracy)
    ml_disease, ml_confidence, top3_diseases = ml.predict_disease(str(image_path))

    # Step 2 — Gemini generates detailed treatment plan
    gemini_result = gemini.diagnose_with_gemini(
        image_path    = str(image_path),
        soil_type     = soil_type,
        climate       = climate_type,
        field_area    = field_area,
        ml_disease    = ml_disease,
        ml_confidence = ml_confidence
    )

    # Step 3 — Save to MongoDB history collection
    record_id = db.save_diagnosis_history(current_user["user_id"], {
        "soil_type"    : soil_type,
        "climate_type" : climate_type,
        "field_area"   : field_area,
        "image_path"   : str(image_path),
        "ml_disease"   : ml_disease,
        "ml_confidence": ml_confidence,
        "gemini_result": gemini_result
    })

    return {
        "id"          : record_id,
        "ml_detection": {
            "top_disease"    : ml_disease,
            "confidence"     : round(ml_confidence * 100, 2) if ml_confidence else 0,
            "top3_diseases"  : top3_diseases,
            "model_available": ml_disease is not None
        },
        "diagnosis"   : gemini_result,
        "image_url"   : f"/uploads/{filename}"
    }


# ══════════════════════════════════════════════════════════════
#  CROP RECOMMENDATION
# ══════════════════════════════════════════════════════════════

@app.post("/new-crop-recommendation", tags=["Recommendation"])
def new_crop_recommendation(
    req         : CropRecommendationRequest,
    current_user = Depends(get_current_user)
):
    # Step 1 — ML model recommends the crop
    # N,P,K,ph,temp,humidity → Model A (ExtraTrees, 99.55% accuracy)
    # state,season,soil,area,rainfall → Model B (RandomForest, 83.14% accuracy)
    ml_result = ml.predict_crop_smart({
        "N"          : req.N,
        "P"          : req.P,
        "K"          : req.K,
        "ph"         : req.pH,
        "temperature": req.temperature,
        "humidity"   : req.humidity,
        "rainfall"   : req.rainfall,
        "soil_type"  : req.soil_type,
        "state"      : req.state,
        "season"     : req.season,
        "area"       : req.area,
    })

    # Get top recommended crop from ML
    top_crops = ml_result["top_crops"]
    top_crop_name = top_crops[0]["crop"] if top_crops else "Rice"

    # Step 2 — Gemini generates cultivation plan for ML's top crop
    gemini_plan = gemini.get_crop_plan_from_gemini(
        crop_name = top_crop_name,
        soil_type = req.soil_type or "Unknown",
        state     = req.state     or "Unknown",
        season    = req.season    or "Unknown",
        area      = req.area      or 500,
        rainfall  = req.rainfall  or 100
    )

    # Step 3 — Save to MongoDB history collection
    record_id = db.save_recommendation_history(current_user["user_id"], {
        "soil_type"  : req.soil_type,
        "state"      : req.state,
        "season"     : req.season,
        "area"       : req.area,
        "rainfall"   : req.rainfall,
        "top_crops"  : top_crops,
        "gemini_plan": gemini_plan
    })

    return {
        "id"             : record_id,
        "ml_predictions" : top_crops,
        "ml_confidence"  : ml_result["top_confidence"],
        "recommendation" : gemini_plan
    }


@app.get("/crop-options", tags=["Recommendation"])
def crop_options():
    """Returns valid seasons, states, soil types for frontend dropdowns."""
    return ml.get_available_options()


# ══════════════════════════════════════════════════════════════
#  HISTORY
# ══════════════════════════════════════════════════════════════

@app.get("/diagnosis-history", tags=["History"])
def diagnosis_history(current_user=Depends(get_current_user)):
    return {"history": db.get_diagnosis_history(current_user["user_id"])}


@app.get("/recommendation-history", tags=["History"])
def recommendation_history(current_user=Depends(get_current_user)):
    return {"history": db.get_recommendation_history(current_user["user_id"])}


@app.get("/all-history", tags=["History"])
def all_history(current_user=Depends(get_current_user)):
    return {"history": db.get_all_history(current_user["user_id"])}


@app.get("/user-stats", tags=["History"])
def user_stats(current_user=Depends(get_current_user)):
    return db.get_user_stats(current_user["user_id"])


# ══════════════════════════════════════════════════════════════
#  SAVED RESULTS
# ══════════════════════════════════════════════════════════════

@app.post("/save-result", tags=["Results"])
def save_result(req: SaveResultRequest, current_user=Depends(get_current_user)):
    record_id = db.save_result(current_user["user_id"], req.result_type, req.data)
    return {"id": record_id, "message": "Result saved successfully"}


@app.get("/get-saved-results", tags=["Results"])
def get_saved_results(
    result_type : Optional[str] = None,
    current_user = Depends(get_current_user)
):
    return {"results": db.get_saved_results(current_user["user_id"], result_type)}


@app.delete("/delete-result/{result_id}", tags=["Results"])
def delete_result(result_id: str, current_user=Depends(get_current_user)):
    deleted = db.delete_saved_result(result_id, current_user["user_id"])
    if not deleted:
        raise HTTPException(status_code=404, detail="Result not found")
    return {"message": "Result deleted successfully"}


# ══════════════════════════════════════════════════════════════
#  ANALYTICS  (ICRISAT 50-year dataset)
# ══════════════════════════════════════════════════════════════

@app.get("/analytics/options", tags=["Analytics"])
def analytics_options():
    return {
        "crops" : analytics.get_available_crops(),
        "states": analytics.get_available_states()
    }


@app.get("/analytics/yield-trend", tags=["Analytics"])
def yield_trend(state: str, crop: str, year_from: int = 2000, year_to: int = 2017):
    data    = analytics.get_yield_trend(state, crop, year_from, year_to)
    insight = gemini.get_analytics_insight(state, crop, year_from, year_to, "yield trend")
    return {"data": data, "insight": insight}


@app.get("/analytics/production-by-state", tags=["Analytics"])
def production_by_state(crop: str, year: int = 2015):
    return {"data": analytics.get_production_by_state(crop, year)}


@app.get("/analytics/area-vs-yield", tags=["Analytics"])
def area_vs_yield(state: str, crop: str):
    return {"data": analytics.get_area_vs_yield(state, crop)}


@app.get("/analytics/crop-comparison", tags=["Analytics"])
def crop_comparison(state: str, year_from: int = 2010, year_to: int = 2017):
    return {"data": analytics.get_multi_crop_comparison(state, year_from, year_to)}


@app.get("/analytics/top-states", tags=["Analytics"])
def top_states(crop: str, year: int = 2015):
    return {"data": analytics.get_top_states_for_crop(crop, year)}


@app.get("/analytics/national-trend", tags=["Analytics"])
def national_trend(crop: str):
    return {"data": analytics.get_national_trend(crop)}


# ══════════════════════════════════════════════════════════════
#  WEATHER ADVICE
# ══════════════════════════════════════════════════════════════

@app.get("/weather-advice", tags=["Weather"])
def weather_advice(
    temperature : float,
    humidity    : float,
    rainfall    : float,
    location    : str,
    current_user = Depends(get_current_user)
):
    return gemini.get_weather_farming_advice(temperature, humidity, rainfall, location)


# ══════════════════════════════════════════════════════════════
#  MODEL INFO
# ══════════════════════════════════════════════════════════════

@app.get("/model-info", tags=["Info"])
def model_info():
    options = ml.get_available_options()
    disease = ml.get_disease_model_info()
    return {
        "crop_model_a": {
            "type"    : "ExtraTrees Classifier",
            "accuracy": f"{options['model_a_accuracy']}%",
            "crops"   : len(options["npk_crops"]),
            "features": "N, P, K, temperature, humidity, pH, rainfall"
        },
        "crop_model_b": {
            "type"    : "RandomForest Classifier",
            "accuracy": f"{options['model_b_accuracy']}%",
            "crops"   : len(options["yield_crops"]),
            "features": "Season, State, Soil Type, Area, Rainfall"
        },
        "disease_model": disease
    }


# ══════════════════════════════════════════════════════════════
#  HEALTH
# ══════════════════════════════════════════════════════════════

@app.get("/", tags=["Health"])
def root():
    return {
        "app"    : "AgriTech",
        "tagline": "a smart way for agriculture",
        "status" : "running",
        "version": "2.0.0",
        "docs"   : "http://localhost:8000/docs"
    }


@app.get("/health", tags=["Health"])
def health():
    return {
        "status"  : "healthy",
        "database": "connected",
        "models"  : "loaded",
        "ai"      : "gemini-2.5-flash"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=False)