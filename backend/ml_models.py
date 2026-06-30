"""
AgriTech — ML Models Handler
=============================
Manages all three ML models:

  Model A  ->  ExtraTreesClassifier   on NPK + weather features      (99.55% accuracy, 22 crops)
  Model B  ->  RandomForestClassifier on cleaned_crop_yield.csv       (83.14% accuracy, 52 crops)
  Model C  ->  ResNet50 features + RandomForestClassifier             (97.82% accuracy, 15 diseases)

Routing logic:
  Crop recommendation:
    - User provides N, P, K, pH, temperature, humidity → Model A
    - User provides State, Season, Soil Type, Area, Rainfall → Model B
    - ML always decides the crop; Gemini generates the cultivation plan

  Disease detection:
    - ML detects disease from image using CNN + RandomForest
    - Gemini generates the detailed treatment plan based on ML result
"""

import json
import logging
import pickle

import joblib
import numpy as np
from pathlib import Path

logger    = logging.getLogger(__name__)
MODEL_DIR = Path(__file__).parent / "models"

# ── Lazy-loaded globals — Crop Models ────────────────────────
_model_a   = None
_model_b   = None
_le_crop_a = None
_le_crop_b = None
_le_season = None
_le_state  = None
_le_soil   = None
_report_a  = None
_report_b  = None
_lookup_b  = None

# ── Lazy-loaded globals — Disease Model ──────────────────────
_cnn_model       = None
_rf_disease      = None
_disease_classes = None
_disease_meta    = None
_transform       = None


# ═════════════════════════════════════════════════════════════
#  LOADERS
# ═════════════════════════════════════════════════════════════

def _load_model_a():
    global _model_a, _le_crop_a, _report_a
    if _model_a is not None:
        return
    try:
        _model_a   = joblib.load(MODEL_DIR / "model_a.pkl")
        _le_crop_a = joblib.load(MODEL_DIR / "le_crop_a.pkl")
        with open(MODEL_DIR / "report_a.json") as f:
            _report_a = json.load(f)
        logger.info(
            f"Model A loaded — {_report_a['model']} "
            f"| {_report_a['accuracy']*100:.2f}% "
            f"| {len(_report_a['crops'])} crops"
        )
    except FileNotFoundError as e:
        logger.error(f"Model A file missing: {e}")
        raise


def _load_model_b():
    global _model_b, _le_crop_b, _le_season, _le_state, _le_soil, _report_b, _lookup_b
    if _model_b is not None:
        return
    try:
        _model_b   = joblib.load(MODEL_DIR / "model_b.pkl")
        _le_crop_b = joblib.load(MODEL_DIR / "le_crop_b.pkl")
        _le_season = joblib.load(MODEL_DIR / "le_season.pkl")
        _le_state  = joblib.load(MODEL_DIR / "le_state.pkl")
        _le_soil   = joblib.load(MODEL_DIR / "le_soil.pkl")
        with open(MODEL_DIR / "report_b.json") as f:
            _report_b = json.load(f)
        lookup_path = MODEL_DIR / "lookup_b.json"
        if lookup_path.exists():
            with open(lookup_path) as f:
                _lookup_b = json.load(f)
            logger.info(f"Lookup B loaded — {len(_lookup_b.get('by_state_soil_season',{}))} entries")
        else:
            _lookup_b = {'global': {'fert': 3609.0, 'pest': 516.0, 'yield': 1.01, 'prod': 13866.0}}
            logger.warning("lookup_b.json not found — using global defaults")
        logger.info(
            f"Model B loaded — {_report_b['model']} "
            f"| {_report_b['accuracy']*100:.2f}% "
            f"| {len(_report_b['crops'])} crops"
        )
    except FileNotFoundError as e:
        logger.error(f"Model B file missing: {e}")
        raise


def _lookup_derived(state: str, soil_type: str, season: str) -> dict:
    """Derive Fertilizer, Pesticide, Yield from lookup table."""
    key1 = f"{state}|{soil_type}|{season}"
    if key1 in _lookup_b.get('by_state_soil_season', {}):
        return _lookup_b['by_state_soil_season'][key1]
    key2 = f"{state}|{soil_type}"
    if key2 in _lookup_b.get('by_state_soil', {}):
        return _lookup_b['by_state_soil'][key2]
    if soil_type in _lookup_b.get('by_soil', {}):
        return _lookup_b['by_soil'][soil_type]
    return _lookup_b.get('global', {'fert': 3609.0, 'pest': 516.0, 'yield': 1.01, 'prod': 13866.0})


def _load_disease_model() -> bool:
    global _cnn_model, _rf_disease, _disease_classes, _disease_meta, _transform
    if _rf_disease is not None:
        return True

    rf_path   = MODEL_DIR / "disease_rf_model.pkl"
    cnn_path  = MODEL_DIR / "disease_cnn_features.pt"
    cls_path  = MODEL_DIR / "disease_classes.json"
    meta_path = MODEL_DIR / "disease_metadata.json"

    if not rf_path.exists():
        logger.warning("disease_rf_model.pkl not found — disease model unavailable")
        return False

    try:
        import torch
        from torchvision import models, transforms as T

        with open(cls_path) as f:
            _disease_classes = json.load(f)

        if meta_path.exists():
            with open(meta_path) as f:
                _disease_meta = json.load(f)

        with open(rf_path, "rb") as f:
            _rf_disease = pickle.load(f)

        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        resnet = models.resnet50(weights=None)
        resnet = torch.nn.Sequential(*list(resnet.children())[:-1])

        if cnn_path.exists():
            state_dict = torch.load(str(cnn_path), map_location=device)
            resnet.load_state_dict(state_dict)

        resnet.eval()
        resnet.to(device)
        _cnn_model = resnet

        _transform = T.Compose([
            T.Resize((224, 224)),
            T.ToTensor(),
            T.Normalize(
                mean=[0.485, 0.456, 0.406],
                std =[0.229, 0.224, 0.225]
            )
        ])

        logger.info(
            f"Disease model loaded — "
            f"{_disease_meta.get('accuracy', 0)*100:.2f}% accuracy "
            f"| {len(_disease_classes)} classes"
        )
        return True

    except Exception as e:
        logger.error(f"Disease model load failed: {e}")
        return False


# ═════════════════════════════════════════════════════════════
#  PUBLIC — AVAILABLE OPTIONS
# ═════════════════════════════════════════════════════════════

def get_available_options() -> dict:
    """Returns all valid input values for frontend dropdowns."""
    _load_model_a()
    _load_model_b()
    return {
        "npk_crops"        : _report_a["crops"],
        "model_a_accuracy" : round(_report_a["accuracy"] * 100, 2),
        "seasons"          : _report_b["seasons"],
        "states"           : _report_b["states"],
        "soils"            : _report_b["soils"],
        "soil_types"       : _report_b["soils"],   # alias for frontend
        "yield_crops"      : _report_b["crops"],
        "model_b_accuracy" : round(_report_b["accuracy"] * 100, 2),
    }


# ═════════════════════════════════════════════════════════════
#  MODEL A — NPK PREDICTION (ExtraTreesClassifier)
# ═════════════════════════════════════════════════════════════

def predict_crop_npk(
    N: float, P: float, K: float,
    temperature: float, humidity: float,
    ph: float, rainfall: float
) -> tuple:
    """
    Predict best crops using NPK + weather features (Model A).
    Returns: (top3_list, top_confidence, "model_a")
    """
    _load_model_a()

    X       = np.array([[N, P, K, temperature, humidity, ph, rainfall]])
    probs   = _model_a.predict_proba(X)[0]
    top3idx = np.argsort(probs)[-3:][::-1]

    results = [
        {
            "crop"      : _le_crop_a.classes_[i],
            "confidence": round(float(probs[i]) * 100, 2)
        }
        for i in top3idx
    ]
    top_confidence = float(probs[top3idx[0]])

    logger.info(f"Model A → {results[0]['crop']} ({results[0]['confidence']}%)")
    return results, top_confidence, "model_a"


# ═════════════════════════════════════════════════════════════
#  MODEL B — STATE / SOIL PREDICTION (RandomForestClassifier)
# ═════════════════════════════════════════════════════════════

def predict_crop_state(
    soil_type: str, state: str, season: str,
    area: float, rainfall: float
) -> tuple:
    """
    Predict best crops using 5 user inputs (Model B).
    User provides: state, soil_type, season, area (hectares), rainfall (mm)
    Internal: Fertilizer, Pesticide, Yield derived via lookup table
    Dataset: cleaned_crop_yield.csv (16,168 samples, 53 crops)
    Returns: (top3_list, top_confidence, "model_b")
          or (None, error_message, "error") on bad inputs
    """
    _load_model_b()

    if season not in _le_season.classes_:
        return (None, f"Unknown season '{season}'. Valid: {list(_le_season.classes_)}", "error")
    if state not in _le_state.classes_:
        return (None, f"State '{state}' not in training data.", "error")
    if soil_type not in _le_soil.classes_:
        return (None, f"Soil type '{soil_type}' not recognized. Valid: {list(_le_soil.classes_)}", "error")

    # Encode categoricals
    s  = _le_season.transform([season])[0]
    st = _le_state.transform([state])[0]
    so = _le_soil.transform([soil_type])[0]

    # Derive Fertilizer, Pesticide, Yield, Production from lookup table
    lk = _lookup_derived(state, soil_type, season)
    fert  = lk['fert']
    pest  = lk['pest']
    yld   = lk['yield']
    prod  = lk['prod']

    # Feature engineering — MUST match train_model_b.py exactly
    area_log  = np.log1p(area)
    rain_log  = np.log1p(rainfall)
    fert_log  = np.log1p(fert)
    pest_log  = np.log1p(pest)
    yield_log = np.log1p(yld)
    prod_log  = np.log1p(prod)

    # Bins
    if rainfall <= 500:      rain_cat = 0
    elif rainfall <= 1000:   rain_cat = 1
    elif rainfall <= 1500:   rain_cat = 2
    elif rainfall <= 2500:   rain_cat = 3
    else:                    rain_cat = 4

    if area <= 100:          area_cat = 0
    elif area <= 1000:       area_cat = 1
    elif area <= 10000:      area_cat = 2
    elif area <= 100000:     area_cat = 3
    else:                    area_cat = 4

    # Interactions
    soil_season       = so * 10 + s
    state_season      = st * 10 + s
    soil_state        = so * 100 + st
    state_soil_season = st * 1000 + so * 10 + s

    # Ratios
    fert_per_area   = fert / (area + 1)
    pest_per_area   = pest / (area + 1)
    rain_per_area   = rainfall / (area + 1)
    fert_pest_ratio = fert / (pest + 1)
    prod_per_area   = prod / (area + 1)
    yield_per_rain  = yld / (rainfall / 1000 + 1)
    fert_rain       = fert * rainfall / 1e6

    # Feature vector — order MUST match training (28 features)
    X = np.array([[
        st, s, so,                                              # encoded (3)
        area, rainfall, fert, pest,                             # numeric (4)
        yld, prod,                                               # output-derived (2)
        area_log, rain_log, fert_log, pest_log,                 # logs (4)
        yield_log, prod_log,                                     # logs (2)
        rain_cat, area_cat,                                      # bins (2)
        soil_season, state_season, soil_state, state_soil_season, # interactions (4)
        fert_per_area, pest_per_area, rain_per_area,             # ratios (3)
        fert_pest_ratio, prod_per_area, yield_per_rain, fert_rain, # ratios (4)
    ]])

    probs   = _model_b.predict_proba(X)[0]
    top3idx = np.argsort(probs)[-3:][::-1]

    results = [
        {"crop": _le_crop_b.classes_[i], "confidence": round(float(probs[i]) * 100, 2)}
        for i in top3idx
    ]
    top_confidence = float(probs[top3idx[0]])

    logger.info(f"Model B -> {results[0]['crop']} ({results[0]['confidence']}%)")
    return results, top_confidence, "model_b"


# ═════════════════════════════════════════════════════════════
#  SMART ROUTER — ML always recommends, Gemini adds plan
# ═════════════════════════════════════════════════════════════

def predict_crop_smart(inputs: dict) -> dict:
    """
    Auto-selects Model A or B based on available inputs.
    Returns: { top_crops, top_confidence, error }
    """
    N        = inputs.get("N")
    P        = inputs.get("P")
    K        = inputs.get("K")
    ph       = inputs.get("ph")
    temp     = inputs.get("temperature")
    humidity = inputs.get("humidity")
    rainfall = inputs.get("rainfall", 100.0)
    soil     = inputs.get("soil_type")
    state    = inputs.get("state")
    season   = inputs.get("season")
    area     = inputs.get("area", 500.0)

    top_crops = None
    top_conf  = 0.0
    error     = None

    # Path A — NPK inputs -> Model A (ExtraTrees)
    if all(v is not None for v in [N, P, K, ph, temp, humidity]):
        try:
            top_crops, top_conf, _ = predict_crop_npk(
                N=float(N), P=float(P), K=float(K),
                temperature=float(temp), humidity=float(humidity),
                ph=float(ph), rainfall=float(rainfall)
            )
        except Exception as e:
            logger.error(f"Model A failed: {e}")
            error = str(e)

    # Path B — State/Season/Soil -> Model B (RandomForest, 53 crops)
    elif all(v is not None for v in [soil, state, season]):
        try:
            result, conf_or_err, src = predict_crop_state(
                soil_type=soil, state=state, season=season,
                area=float(area), rainfall=float(rainfall),
            )
            if src == "error":
                error = conf_or_err
            else:
                top_crops = result
                top_conf  = conf_or_err
        except Exception as e:
            logger.error(f"Model B failed: {e}")
            error = str(e)

    return {
        "top_crops"      : top_crops or [],
        "top_confidence" : round(top_conf * 100, 2) if top_conf < 1 else round(top_conf, 2),
        "error"          : error,
    }


# ═════════════════════════════════════════════════════════════
#  MODEL C — DISEASE PREDICTION (ResNet50 + RandomForest)
# ═════════════════════════════════════════════════════════════

def predict_disease(image_path: str) -> tuple:
    """
    Predict crop disease from image using ResNet50 + RandomForest.

    Returns:
        (disease_name, confidence, top3_list)  on success
        (None, 0.0, [])                         if model unavailable
    """
    if not _load_disease_model():
        return None, 0.0, []

    try:
        import torch
        from PIL import Image

        device = next(_cnn_model.parameters()).device

        img    = Image.open(image_path).convert("RGB")
        tensor = _transform(img).unsqueeze(0).to(device)

        with torch.no_grad():
            features = _cnn_model(tensor).cpu().numpy().flatten()

        probs   = _rf_disease.predict_proba([features])[0]
        top3idx = np.argsort(probs)[-3:][::-1]

        top3 = [
            {
                "disease"   : _disease_classes[i],
                "confidence": round(float(probs[i]) * 100, 2)
            }
            for i in top3idx
        ]

        top_disease = _disease_classes[top3idx[0]]
        top_conf    = float(probs[top3idx[0]])

        logger.info(f"Disease → {top_disease} ({top_conf*100:.1f}%)")
        return top_disease, top_conf, top3

    except Exception as e:
        logger.error(f"Disease prediction error: {e}")
        return None, 0.0, []


def get_disease_model_info() -> dict:
    """Returns metadata about the loaded disease model."""
    if _load_disease_model() and _disease_meta:
        return {
            "model_type"    : _disease_meta.get("model_type", "ResNet50 + RandomForest"),
            "accuracy"      : f"{_disease_meta.get('accuracy', 0)*100:.2f}%",
            "f1_score"      : f"{_disease_meta.get('f1_score', 0)*100:.2f}%",
            "num_classes"   : _disease_meta.get("num_classes", 15),
            "total_images"  : _disease_meta.get("total_images", 41276),
            "classes"       : _disease_classes,
            "status"        : "loaded"
        }
    return {
        "status": "not loaded",
        "reason": "Place disease_rf_model.pkl in backend/models/"
    }