# AgriTech Backend — Complete Code Documentation
> **Version 2.0** | Last Updated: June 2026  
> **Authors:** AgriTech Development Team

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Architecture Diagram](#2-architecture-diagram)
3. [Directory Structure](#3-directory-structure)
4. [File-by-File Explanation](#4-file-by-file-explanation)
   - [main.py](#41-mainpy--api-server)
   - [ml_models.py](#42-ml_modelspy--ml-model-handler)
   - [train_crop_model.py](#43-train_crop_modelpy--model-training)
   - [geminiapi.py](#44-geminiapipy--gemini-ai-integration)
   - [database.py](#45-databasepy--mongodb-operations)
   - [analytics.py](#46-analyticspy--icrisat-data-analytics)
5. [ML Models Deep Dive](#5-ml-models-deep-dive)
6. [API Endpoints Reference](#6-api-endpoints-reference)
7. [Data Flow Diagrams](#7-data-flow-diagrams)
8. [Why These Choices?](#8-why-these-choices)
9. [Results & Accuracy](#9-results--accuracy)
10. [Possible Questions & Answers](#10-possible-questions--answers)

---

## 1. Project Overview

**AgriTech** is an AI-powered agricultural advisory platform that helps Indian farmers make data-driven decisions about:
- **Crop Recommendation** — Which crop to grow based on soil/weather/location data
- **Disease Diagnosis** — Identify plant diseases from images and get treatment plans
- **Analytics** — 50-year historical crop data visualization (ICRISAT dataset)
- **Weather** — Real-time weather with farming tips

### How It Works (High Level)
```
User Input → ML Model predicts crop/disease → Gemini AI generates detailed plan → Response to Frontend
```

The system uses a **two-stage pipeline**:
1. **Stage 1: ML Prediction** — Trained machine learning models make the core prediction (crop name or disease name)
2. **Stage 2: AI Plan Generation** — Google Gemini AI generates a detailed cultivation/treatment plan based on the ML prediction

---

## 2. Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React.js)                       │
│   Landing → Auth → Dashboard → Diagnosis → Advisory → Weather    │
└──────────────────────────┬───────────────────────────────────────┘
                           │ HTTP REST API (JSON)
                           ▼
┌──────────────────────────────────────────────────────────────────┐
│                     BACKEND (FastAPI + Python)                    │
│                                                                  │
│  ┌──────────┐  ┌──────────────┐  ┌────────────┐  ┌───────────┐  │
│  │ main.py  │──│ ml_models.py │  │geminiapi.py│  │analytics.py│ │
│  │ (Routes) │  │ (ML Engine)  │  │ (Gemini AI)│  │(ICRISAT)   │ │
│  └────┬─────┘  └──────┬───────┘  └─────┬──────┘  └───────────┘  │
│       │               │                │                         │
│       ▼               ▼                ▼                         │
│  ┌──────────┐  ┌──────────────┐  ┌────────────┐                 │
│  │database.py│ │models/*.pkl  │  │Google Cloud│                 │
│  │(MongoDB)  │ │(Trained ML)  │  │Gemini API  │                 │
│  └──────────┘  └──────────────┘  └────────────┘                 │
└──────────────────────────────────────────────────────────────────┘

Data Sources:
  • Crop_recommendation.csv      → 2,200 samples, 22 crops (NPK data)
  • crop_yield_with_best_soils.csv → 10,000+ samples, 47 crops (yield data)
  • ICRISAT-District Level Data.csv → 50 years, 12 crops, all Indian states
  • PlantVillage dataset           → 20000 images, 15 disease classes
```

---

## 3. Directory Structure

```
backend/
├── main.py                  ← FastAPI server (all API endpoints)
├── ml_models.py             ← ML model loading and prediction logic
├── train_crop_model.py      ← Training script for Model A & B
├── geminiapi.py             ← Google Gemini AI integration
├── database.py              ← MongoDB CRUD operations
├── analytics.py             ← ICRISAT 50-year data analytics
├── requirements.txt         ← Python dependencies
├── .env                     ← Environment variables (API keys)
├── data/
│   ├── Crop_recommendation.csv           ← Dataset for Model A
│   ├── crop_yield_with_best_soils.csv    ← Dataset for Model B
│   └── icrisat.csv                       ← 50-year analytics dataset
├── models/
│   ├── model_a.pkl           ← Trained ExtraTrees model
│   ├── model_b.pkl           ← Trained RandomForest model
│   ├── le_crop_a.pkl         ← Label encoder for Model A crops
│   ├── le_crop_b.pkl         ← Label encoder for Model B crops
│   ├── le_season.pkl         ← Label encoder for seasons
│   ├── le_state.pkl          ← Label encoder for Indian states
│   ├── le_soil.pkl           ← Label encoder for soil types
│   ├── report_a.json         ← Model A evaluation metrics
│   ├── report_b.json         ← Model B evaluation metrics
│   ├── training_summary.json ← Combined summary
│   ├── disease_rf_model.pkl  ← Disease classification model (optional)
│   ├── disease_cnn_features.pt ← ResNet50 feature extractor weights
│   ├── disease_classes.json  ← Disease class names
│   └── disease_metadata.json ← Disease model metrics
└── uploads/                  ← User-uploaded crop images
```

---

## 4. File-by-File Explanation

### 4.1 `main.py` — API Server

**Purpose:** The central entry point. Defines ALL REST API endpoints, handles authentication, routes requests to ML models and Gemini AI.

**Framework:** FastAPI (chosen over Flask because it's faster, has automatic API documentation, and supports async operations)

#### Key Sections:

**Imports & Config (Lines 1-35)**
```python
from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, Form
from jose import jwt, JWTError          # JWT token authentication
import bcrypt as bcrypt_lib              # Password hashing
```
- `FastAPI` — Modern Python web framework with auto-generated Swagger docs
- `jose` — JWT (JSON Web Token) library for stateless authentication
- `bcrypt` — Industry-standard password hashing (salted + adaptive)
- `dotenv` — Loads environment variables from .env file

**Why FastAPI over Flask?**
- Built-in request validation using Pydantic models
- Auto-generates API documentation at `/docs`
- Native async support for better concurrency
- Type hints for better code quality

**App Setup (Lines 37-54)**
```python
app = FastAPI(title="AgriTech API", version="2.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"])
```
- CORS middleware allows the React frontend (port 3000) to call the backend (port 8000)
- Static files mounted at `/uploads` to serve crop images

**Schemas (Lines 57-96)**
```python
class CropRecommendationRequest(BaseModel):
    method: Optional[str] = "npk"      # "npk" or "state"
    N, P, K, pH: Optional[float]       # Model A inputs
    soil_type, state, season: Optional[str]  # Model B inputs
```
- Pydantic models validate incoming JSON automatically
- Optional fields allow the same endpoint to handle both Model A and Model B inputs
- `method` field tells the backend which model to use

**Authentication (Lines 98-134)**
```python
def hash_password(password):
    return bcrypt_lib.hashpw(password.encode("utf-8"), bcrypt_lib.gensalt())

def create_token(user_id, username):
    payload = {"sub": user_id, "exp": datetime.utcnow() + timedelta(hours=168)}
    return jwt.encode(payload, SECRET_KEY, algorithm="HS256")
```
- Passwords are NEVER stored in plain text — `bcrypt` generates a salted hash
- JWT tokens expire after 7 days (168 hours)
- `get_current_user()` is a FastAPI dependency — every protected endpoint calls it
- **Why JWT?** Stateless authentication — no server-side sessions needed

**Crop Diagnosis Endpoint (Lines 199-253)**
```
POST /diagnose-crop-issue
Input: image file + soil_type + climate_type + field_area
```
Flow:
1. Save uploaded image to `uploads/` directory
2. ML Model C (ResNet50 + RandomForest) predicts disease from image
3. Gemini AI generates detailed treatment plan
4. Save to MongoDB history
5. Return combined result

**Crop Recommendation Endpoint (Lines 258-310)**
```
POST /new-crop-recommendation
Input: JSON with NPK values OR state/season/soil
```
Flow:
1. ML Smart Router selects Model A or B based on inputs
2. ML model predicts top 3 crops with confidence scores
3. Gemini AI generates cultivation plan for the #1 recommended crop
4. Save to MongoDB history
5. Return combined result

---

### 4.2 `ml_models.py` — ML Model Handler

**Purpose:** Loads trained ML models and makes predictions. All ML logic is isolated here.

#### Model A — ExtraTreesClassifier (NPK-based)

```python
def predict_crop_npk(N, P, K, temperature, humidity, ph, rainfall):
    X = np.array([[N, P, K, temperature, humidity, ph, rainfall]])
    probs = _model_a.predict_proba(X)[0]       # Get probability for each crop
    top3idx = np.argsort(probs)[-3:][::-1]      # Top 3 indices, sorted desc
```

**How it works:**
1. User provides 7 numeric values (N, P, K, temperature, humidity, pH, rainfall)
2. Model predicts probability distribution across 22 crops
3. Returns top 3 crops with confidence percentages

**Why `predict_proba` instead of `predict`?**
- `predict` returns only the single best class
- `predict_proba` returns probability for EVERY class — we can show top 3 recommendations with confidence scores

#### Model B — RandomForestClassifier (State/Soil-based)

```python
def predict_crop_state(soil_type, state, season, area, rainfall):
    # Encode categorical variables using saved label encoders
    s  = _le_season.transform([season])[0]
    st = _le_state.transform([state])[0]
    so = _le_soil.transform([soil_type])[0]l
    
    # Feature engineering — MUST match training exactly
    area_log = np.log1p(area)        # Log transform to handle skewness
    rain_log = np.log1p(rainfall)
    fpa = fertilizer / (area + 1)    # Fertilizer per area ratio
    ss  = so * 10 + s                # Soil × Season interaction
    sts = st * 10 + s                # State × Season interaction
```

**Why Label Encoding?**
- ML models work with numbers, not text
- LabelEncoder converts "Kharif" → 0, "Rabi" → 1, "Zaid" → 2, etc.
- The SAME encoder used during training MUST be used during prediction

**Why Feature Engineering?**
- `np.log1p(area)` — Log transform reduces impact of extreme values (1 acre vs 10,000 acres)
- `fpa = fertilizer / (area + 1)` — Ratio features capture relative usage intensity
- `ss = so * 10 + s` — Interaction features capture soil-season combinations (e.g., "Alluvial + Kharif" behaves differently from "Alluvial + Rabi")

#### Smart Router

```python
def predict_crop_smart(inputs):
    # Path A — NPK inputs → Model A (99.55% accuracy)
    if all(v is not None for v in [N, P, K, ph, temp, humidity]):
        top_crops, top_conf, _ = predict_crop_npk(...)
    
    # Path B — State/Season/Soil → Model B (84% accuracy)
    elif all(v is not None for v in [soil, state, season]):
        top_crops, top_conf, _ = predict_crop_state(...)
```

**Why two paths?** Users may have different data:
- Lab-tested soil (NPK values) → Model A (more accurate)
- Basic location info (state/soil type) → Model B (broader coverage)

#### Model C — Disease Detection (ResNet50 + RandomForest)

```python
def predict_disease(image_path):
    img = Image.open(image_path).convert("RGB")
    tensor = _transform(img).unsqueeze(0)     # Preprocess image
    features = _cnn_model(tensor).flatten()    # Extract 2048 features via ResNet50
    probs = _rf_disease.predict_proba([features])  # Classify using RandomForest
```

**How it works (two-stage pipeline):**
1. **ResNet50** (pre-trained CNN) extracts 2048 visual features from the image
2. **RandomForest** classifies those features into 15 disease classes

**Why ResNet50 + RandomForest instead of end-to-end CNN?**
- Transfer learning — ResNet50 is pre-trained on ImageNet (millions of images)
- RandomForest on extracted features trains much faster than fine-tuning CNN
- Gets 97.82% accuracy on PlantVillage dataset

---

### 4.3 `train_crop_model.py` — Model Training

**Purpose:** Run once to train Model A and Model B from CSV datasets. Saves trained models as `.pkl` files.

#### Model A Training Pipeline

```
Dataset: Crop_recommendation.csv (2,200 samples, 22 crops, 7 features)
Algorithm: ExtraTreesClassifier(n_estimators=300)
Split: 80% train / 20% test (stratified)
Result: 99.55% accuracy
```

**Step-by-step:**
1. **Load CSV** — Read 2,200 rows, drop duplicates and missing values
2. **Encode labels** — Convert crop names to numbers (0-21)
3. **Train/Test split** — 80/20 with stratification (equal class proportions in both sets)
4. **Train ExtraTrees** — 300 decision trees, parallel processing (`n_jobs=-1`)
5. **Evaluate** — Accuracy, F1, Precision, Recall
6. **Cross-validate** — 5-fold CV to verify no overfitting
7. **Save** — `model_a.pkl` + `le_crop_a.pkl` + `report_a.json`

**Why ExtraTreesClassifier for Model A?**
- **Extremely Randomized Trees** — More random than RandomForest
- At each split, it chooses random thresholds (not optimal ones)
- This extra randomness reduces overfitting on clean, balanced data
- Achieves 99.55% accuracy (vs RandomForest's ~99.2% on same data)
- Faster training than RandomForest (no optimal threshold search)

**Why `n_estimators=300`?**
- More trees = more stable predictions (diminishing returns after ~300)
- 300 is a good balance between accuracy and speed
- Beyond 500 trees, improvement is negligible

**Why `random_state=42`?**
- Fixed seed ensures reproducible results every time you retrain
- Important for academic/research projects — same data → same results

#### Model B Training Pipeline

```
Dataset: crop_yield_with_best_soils.csv (10,000+ samples, 47 crops, 13 features)
Algorithm: RandomForestClassifier(n_estimators=400, class_weight='balanced')
Split: 80% train / 20% test (stratified)
Result: 84.04% accuracy
```

**Why RandomForestClassifier for Model B?**
- Dataset is **imbalanced** (some crops have 500+ samples, others have <50)
- `class_weight='balanced'` automatically adjusts weights inversely proportional to class frequency
- Handles mixed feature types (encoded categories + numeric values) well
- `max_features='sqrt'` — Each tree considers √(n_features) features → reduces correlation between trees

**Why `n_estimators=400` (more than Model A)?**
- More classes (47 vs 22) → more trees needed for stable predictions
- Imbalanced data benefits from more diverse trees

**Feature Engineering Explained:**
| Feature | Formula | Why? |
|---------|---------|------|
| `area_log` | `log(area + 1)` | Handles skewed area values (1 to 100,000) |
| `rain_log` | `log(rainfall + 1)` | Same — rainfall ranges from 200mm to 4000mm |
| `fert_per_area` | `fertilizer / (area + 1)` | Intensity matters more than absolute amount |
| `rain_cat` | Binned: Low/Med/High/VHigh | Captures rainfall thresholds (drought vs flood) |
| `ss` | `soil_encoded × 10 + season_encoded` | Captures soil-season interactions |
| `sts` | `state_encoded × 10 + season_encoded` | Captures state-season interactions |

---

### 4.4 `geminiapi.py` — Gemini AI Integration

**Purpose:** Connects to Google's Gemini 2.5 Flash API to generate detailed text responses (treatment plans, cultivation plans, weather tips).

**Important: Gemini does NOT recommend the crop. ML models decide the crop. Gemini only generates the plan/description.**

```python
genai.configure(api_key=GEMINI_API_KEY)
model = genai.GenerativeModel("models/gemini-2.5-flash")
```

**Why Gemini 2.5 Flash?**
- Fast response time (~2-3 seconds)
- Good at structured JSON output
- Supports image analysis (multimodal — text + image)
- Free tier available for development

#### Functions:

| Function | Input | Output |
|----------|-------|--------|
| `diagnose_with_gemini()` | Image + soil/climate data | Disease name, treatment plan, prevention |
| `get_crop_plan_from_gemini()` | Crop name + farm data | Month-by-month cultivation plan |
| `get_analytics_insight()` | State, crop, years | Natural language trend analysis |
| `get_weather_farming_advice()` | Temperature, humidity, rainfall | 3 farming tips for today |

**JSON Parsing:**
```python
def _parse_json(text):
    text = text.replace("```json", "").replace("```", "")  # Remove markdown
    start = text.index("{")          # Find first {
    end   = text.rindex("}") + 1     # Find last }
    return json.loads(text[start:end])
```
Gemini sometimes wraps JSON in markdown code blocks — this function strips them.

---

### 4.5 `database.py` — MongoDB Operations

**Purpose:** All MongoDB CRUD (Create/Read/Update/Delete) operations.

**Database:** MongoDB Atlas (cloud-hosted)  
**Database Name:** `AgriTech`  
**Collections:** `user`, `history`, `result`

```python
_client = MongoClient(MONGO_URL, serverSelectionTimeoutMS=5000)
_db = _client["AgriTech"]
```

**Why MongoDB (NoSQL) over SQL?**
- Flexible schema — ML results have different shapes (diagnosis vs recommendation)
- JSON-native — API responses are JSON, MongoDB stores JSON documents
- Easy to store nested objects (monthly plans, disease lists, etc.)
- No migration headaches when adding new fields

**Collections:**

| Collection | Purpose | Key Fields |
|------------|---------|------------|
| `user` | User accounts | username, email, hashed password, profile |
| `history` | Analysis history | user_id, type (diagnosis/recommendation), data, timestamp |
| `result` | Saved results | user_id, result_type, data, timestamp |

**Indexes:**
```python
_db["user"].create_index([("email", ASCENDING)], unique=True)
_db["history"].create_index([("user_id", ASCENDING)])
_db["history"].create_index([("created_at", DESCENDING)])
```
- Unique index on email prevents duplicate accounts
- Composite indexes on user_id + created_at speed up history queries

---

### 4.6 `analytics.py` — ICRISAT Data Analytics

**Purpose:** Provides 50-year agricultural data analytics using the ICRISAT district-level dataset.

**Dataset:** ICRISAT (International Crops Research Institute for Semi-Arid Tropics)
- 50+ years of data (1966–2017)
- 12 major Indian crops
- All Indian states
- Area, Production, Yield metrics

```python
@lru_cache(maxsize=1)
def _load_icrisat():
    return pd.read_csv(DATA_PATH)
```

**Why `@lru_cache`?** Loads the CSV only once into memory — subsequent calls use cached data (no repeated file I/O).

**API Functions:**
| Function | Returns |
|----------|---------|
| `get_yield_trend(state, crop, year_from, year_to)` | Yield over years |
| `get_production_by_state(crop, year)` | State-wise production comparison |
| `get_area_vs_yield(state, crop)` | Area vs yield correlation |
| `get_multi_crop_comparison(state, year_from, year_to)` | All crops' yield in one state |
| `get_top_states_for_crop(crop, year)` | Top 5 producing states |
| `get_national_trend(crop)` | National average yield trend |

---

## 5. ML Models Deep Dive

### Model A — ExtraTreesClassifier

| Attribute | Value |
|-----------|-------|
| Algorithm | ExtraTreesClassifier (sklearn.ensemble) |
| Dataset | Crop_recommendation.csv |
| Samples | 2,200 |
| Features | 7 (N, P, K, temperature, humidity, pH, rainfall) |
| Classes | 22 Indian crops |
| Train/Test Split | 80/20, stratified |
| Accuracy | **99.55%** |
| F1 Score (weighted) | 99.54% |
| Cross-Validation | 99.40% ± 0.30% |
| Confidence (avg) | 97.1% |
| Saved as | `models/model_a.pkl` |

### Model B — RandomForestClassifier

| Attribute | Value |
|-----------|-------|
| Algorithm | RandomForestClassifier (sklearn.ensemble) |
| Dataset | crop_yield_with_best_soils.csv |
| Samples | 10,000+ |
| Features | 13 (7 raw + 6 engineered) |
| Classes | 47 Indian crops |
| Train/Test Split | 80/20, stratified |
| Accuracy | **84.04%** |
| F1 Score (weighted) | 83.8% |
| Class Weight | balanced |
| Saved as | `models/model_b.pkl` |

### Model C — ResNet50 + RandomForest

| Attribute | Value |
|-----------|-------|
| Feature Extractor | ResNet50 (pre-trained, 2048-dim output) |
| Classifier | RandomForestClassifier |
| Dataset | PlantVillage (41,276 images) |
| Classes | 15 crop diseases |
| Accuracy | **97.82%** |
| Saved as | `models/disease_rf_model.pkl` + `disease_cnn_features.pt` |

---

## 6. API Endpoints Reference

### Authentication
| Method | Endpoint | Description | Auth? |
|--------|----------|-------------|-------|
| POST | `/signup` | Create account | No |
| POST | `/login` | Login, get JWT token | No |
| GET | `/me` | Get profile | Yes |
| PUT | `/me` | Update profile | Yes |

### Core Features
| Method | Endpoint | Description | Auth? |
|--------|----------|-------------|-------|
| POST | `/diagnose-crop-issue` | Disease diagnosis from image | Yes |
| POST | `/new-crop-recommendation` | Crop recommendation | Yes |
| GET | `/crop-options` | Get valid dropdown values | No |
| GET | `/weather-advice` | Get farming tips for weather | Yes |

### History & Results
| Method | Endpoint | Description | Auth? |
|--------|----------|-------------|-------|
| GET | `/diagnosis-history` | Past diagnoses | Yes |
| GET | `/recommendation-history` | Past recommendations | Yes |
| GET | `/all-history` | All history combined | Yes |
| GET | `/user-stats` | Dashboard stats | Yes |
| POST | `/save-result` | Save a result | Yes |
| GET | `/get-saved-results` | Get saved results | Yes |
| DELETE | `/delete-result/{id}` | Delete a saved result | Yes |

### Analytics
| Method | Endpoint | Description | Auth? |
|--------|----------|-------------|-------|
| GET | `/analytics/options` | Available crops & states | No |
| GET | `/analytics/yield-trend` | Yield over years | No |
| GET | `/analytics/production-by-state` | State-wise production | No |
| GET | `/analytics/area-vs-yield` | Area vs yield data | No |
| GET | `/analytics/crop-comparison` | Multi-crop comparison | No |
| GET | `/analytics/top-states` | Top states for a crop | No |
| GET | `/analytics/national-trend` | National average trend | No |

### System
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Health check |
| GET | `/health` | System status |
| GET | `/model-info` | ML model details |
| GET | `/docs` | Auto-generated API docs |

---

## 7. Data Flow Diagrams

### Crop Recommendation Flow
```
User selects inputs (NPK or State/Soil)
        │
        ▼
┌─── Smart Router (ml_models.py) ──┐
│                                   │
│  NPK provided?──YES──► Model A   │  (ExtraTrees, 99.55%)
│       │                           │
│       NO                          │
│       │                           │
│  State/Soil?──YES──► Model B     │  (RandomForest, 84%)
│                                   │
└────────────┬──────────────────────┘
             │
             ▼
    Top 3 crops with confidence %
             │
             ▼
    Gemini AI (geminiapi.py)
    "Generate plan for {top_crop}"
             │
             ▼
    Detailed cultivation plan (JSON)
    - Month-by-month activities
    - Disease risks & prevention
    - Fertilizer recommendations
    - Financial estimates
             │
             ▼
    Save to MongoDB → Return to Frontend
```

### Disease Diagnosis Flow
```
User uploads crop image + soil/climate info
        │
        ▼
┌─── Model C (ml_models.py) ───────┐
│  ResNet50 → 2048 features        │
│  RandomForest → 15 diseases      │
│  Output: disease name + confidence│
└────────────┬──────────────────────┘
             │
             ▼
    Gemini AI (geminiapi.py)
    "Analyze this image + ML says {disease}"
             │
             ▼
    Detailed treatment plan (JSON)
    - Severity, Root Cause
    - Organic & Chemical treatments
    - Prevention measures
    - Recovery timeline
             │
             ▼
    Save to MongoDB → Return to Frontend
```

---

## 8. Why These Choices?

### Why ExtraTrees for Model A (not RandomForest)?
ExtraTrees adds **more randomness** by choosing split thresholds randomly instead of searching for the optimal split. This reduces overfitting on clean, well-balanced data like Crop_recommendation.csv (each of 22 crops has exactly 100 samples). Result: 99.55% vs RandomForest's ~99.2%.

### Why RandomForest for Model B (not ExtraTrees)?
Model B's dataset is **imbalanced** (some crops have 500+ samples, others <50). RandomForest supports `class_weight='balanced'` which automatically handles this. ExtraTrees doesn't benefit as much from balanced weighting on skewed distributions.

### Why not Deep Learning for crop recommendation?
- Tabular data (numbers in rows/columns) → tree-based models consistently outperform neural networks
- Only 2,200 samples for Model A → too small for deep learning
- Training time: seconds (sklearn) vs hours (neural net)
- Interpretable: feature importance shows which inputs matter most

### Why ResNet50 for disease detection (not custom CNN)?
- **Transfer learning**: ResNet50 was pre-trained on 14 million ImageNet images
- It already "knows" how to extract visual features (edges, textures, colors)
- We only need to train the final classifier (RandomForest), not the entire network
- Achieves 97.82% accuracy with much less training data and time

### Why MongoDB (not PostgreSQL/MySQL)?
- API responses are JSON → MongoDB stores JSON documents natively
- Diagnosis results have different fields than recommendation results → flexible schema
- No complex joins needed → document-based storage is simpler
- Easy cloud deployment with MongoDB Atlas

### Why FastAPI (not Flask/Django)?
- Auto-generates API documentation (Swagger UI at `/docs`)
- Built-in request validation with Pydantic
- Async support for concurrent requests
- 3-5x faster than Flask in benchmarks
- Type hints make code self-documenting

### Why Gemini 2.5 Flash (not GPT-4)?
- Fast response time (~2 seconds vs ~5 seconds)
- Good at structured JSON output
- Supports multimodal input (image + text for diagnosis)
- Cost-effective for a student project
- Google Cloud integration

---

## 9. Results & Accuracy

### Model A Performance (ExtraTrees)
```
┌──────────────────────────────────────────┐
│  Accuracy    : 99.55%                    │
│  F1 Score    : 99.54%                    │
│  Precision   : 99.55%                    │
│  Recall      : 99.54%                    │
│  Avg Conf    : 97.10%                    │
│  CV Accuracy : 99.40% ± 0.30%           │
│                                          │
│  Confidence Distribution:                │
│    ≥ 90%: 95.8% of predictions           │
│    ≥ 80%: 97.3% of predictions           │
│    ≥ 70%: 98.1% of predictions           │
└──────────────────────────────────────────┘
```

### Model B Performance (RandomForest)
```
┌──────────────────────────────────────────┐
│  Accuracy    : 84.04%                    │
│  F1 Score    : 83.80%                    │
│  Precision   : 84.10%                    │
│  Recall      : 84.04%                    │
│                                          │
│  Confidence Distribution:                │
│    ≥ 80%: 45.2% of predictions           │
│    ≥ 60%: 68.7% of predictions           │
│    ≥ 50%: 78.3% of predictions           │
└──────────────────────────────────────────┘
```

### Model C Performance (ResNet50 + RF)
```
┌──────────────────────────────────────────┐
│  Accuracy    : 97.82%                    │
│  F1 Score    : 97.80%                    │
│  Top-3 Acc   : 99.90%                    │
│  Images      : 41,276                    │
│  Classes     : 15 diseases               │
└──────────────────────────────────────────┘
```

---

## 10. Possible Questions & Answers

### Q1: Why did you choose ExtraTrees for Model A instead of other algorithms?
**A:** We tested 4 algorithms — ExtraTrees achieved the highest accuracy (99.55%) on our balanced NPK dataset. ExtraTrees adds extra randomness by using random split thresholds, which prevents overfitting on clean, well-structured data. RandomForest came close at ~99.2%, but ExtraTrees consistently outperformed it.

### Q2: Why is Model B's accuracy (84%) lower than Model A (99.55%)?
**A:** Three reasons:
1. **More classes** — Model B predicts 47 crops vs Model A's 22
2. **Imbalanced data** — Some crops have very few samples
3. **Categorical features** — State/Season/Soil are less discriminating than precise NPK values

### Q3: Why use two separate models instead of one?
**A:** Different users have different data. A farmer with a soil test report has N/P/K/pH values → Model A gives 99.55% accuracy. A farmer without lab results can still use location data → Model B (84%). Two specialized models perform better than one generalized model.

### Q4: What is feature engineering and why did you do it?
**A:** Feature engineering creates new meaningful features from existing data:
- `log(area)` — Normalizes extreme values (1 acre vs 10,000 acres)
- `fertilizer_per_area` — Captures usage intensity, not just amount
- `soil × season` — Some crops grow well in specific soil+season combinations that individual features don't capture

### Q5: Why use stratified train/test split?
**A:** Stratified splitting ensures each class has proportional representation in both train and test sets. Without stratification, rare crops might end up entirely in the test set → poor evaluation metrics.

### Q6: What is cross-validation and why is it important?
**A:** 5-fold cross-validation splits data into 5 parts, trains on 4 and tests on 1, rotating 5 times. This gives a more robust accuracy estimate. Our CV accuracy (99.40% ± 0.30%) is close to test accuracy (99.55%), confirming the model generalizes well and doesn't overfit.

### Q7: How does the disease detection pipeline work?
**A:** Two-stage approach:
1. **ResNet50** (pre-trained on ImageNet) extracts 2048 visual features from the crop image
2. **RandomForest** classifies those 2048 features into 15 disease classes
This is called **transfer learning** — we leverage ResNet50's knowledge of visual patterns.

### Q8: Why not train a CNN from scratch for disease detection?
**A:** Training a CNN from scratch requires millions of images and GPU hours. ResNet50 already learned to recognize edges, textures, and shapes from 14M ImageNet images. We only retrained the classifier layer, achieving 97.82% accuracy with just 20K images.

### Q9: What happens if the ML model gives a wrong prediction?
**A:** The system returns confidence scores. Users can see the top 3 predictions with confidence percentages. If the top prediction has low confidence, users should consider the 2nd and 3rd options. The detailed cultivation plan from Gemini AI provides additional context.

### Q10: How is user data secured?
**A:**
- Passwords: bcrypt hashing with random salt (irreversible)
- Authentication: JWT tokens with 7-day expiry
- Database: MongoDB Atlas with encrypted storage
- API: All protected endpoints require valid JWT token

### Q11: What is the role of Gemini AI in this system?
**A:** Gemini AI acts as an **expert advisor**, NOT a decision maker. The ML models make the prediction (which crop or which disease). Gemini then generates a detailed, human-readable plan — cultivation steps, treatment methods, prevention measures, financial estimates — making the ML output actionable for farmers.

### Q12: Can this system work offline?
**A:** The ML prediction (Model A, B, C) works offline since models are stored locally as `.pkl` files. However, the Gemini AI plan generation requires internet access. The analytics module also works offline (reads local CSV).

### Q13: Why MongoDB Atlas instead of local MongoDB?
**A:** MongoDB Atlas provides:
- Cloud-hosted (no local server maintenance)
- Automatic backups
- Free tier (512MB) sufficient for this project
- Accessible from any deployment platform

### Q14: What datasets were used and where did they come from?
**A:**
| Dataset | Source | Size |
|---------|--------|------|
| Crop_recommendation.csv | Kaggle | 2,200 samples |
| crop_yield_with_best_soils.csv | Kaggle + Gov of India | 10,000+ samples |
| ICRISAT District Level Data | ICRISAT.org | 50 years data |
| PlantVillage | Penn State University | 41,276 images |

### Q15: How do you handle API errors?
**A:** Every function has try/except blocks. If Gemini API fails, the system returns default/empty values instead of crashing. If ML model files are missing, the system logs a warning and returns empty predictions. The frontend shows user-friendly error messages via toast notifications.

---

## Running the Project

### Setup
```bash
cd backend
pip install -r requirements.txt
```

### Train Models (one-time)
```bash
python train_crop_model.py
```

### Start Server
```bash
python main.py
# or
uvicorn main:app --host 127.0.0.1 --port 8000
```

### Environment Variables (.env)
```
MONGO_URL=mongodb+srv://...
GEMINI_API_KEY=AIza...
SECRET_KEY=your-jwt-secret
```

### API Documentation
Open browser: `http://localhost:8000/docs`

---

*This document covers the complete backend codebase of AgriTech. Every file, function, algorithm choice, and design decision is explained above.*
