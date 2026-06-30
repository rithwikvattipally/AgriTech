"""
MongoDB setup matches your Compass database exactly:
  Database   : AgriTech
  Collections: user | history | result
"""
from pymongo import MongoClient, ASCENDING, DESCENDING
from bson import ObjectId
from datetime import datetime
import os

MONGO_URL = os.getenv("MONGO_URL", "your-mongodb-atlas-connection-string")
DB_NAME   = "AgriTech"          # ← exact name from Compass

_client = None
_db     = None

def get_db():
    global _client, _db
    if _client is None:
        _client = MongoClient(MONGO_URL, serverSelectionTimeoutMS=5000)
        _db = _client[DB_NAME]
        _create_indexes()
    return _db

def _create_indexes():
    """Called once on first connection."""
    _db["user"].create_index([("email", ASCENDING)],    unique=True)
    _db["user"].create_index([("username", ASCENDING)], unique=True)
    _db["history"].create_index([("user_id", ASCENDING)])
    _db["history"].create_index([("created_at", DESCENDING)])
    _db["result"].create_index([("user_id", ASCENDING)])
    _db["result"].create_index([("created_at", DESCENDING)])


# ═══════════════════════════════════════════════════════════════
#  COLLECTION: user
# ═══════════════════════════════════════════════════════════════

def create_user(username: str, email: str, hashed_password: str) -> str:
    db = get_db()
    doc = {
        "username":   username,
        "email":      email,
        "password":   hashed_password,
        "created_at": datetime.utcnow(),
        "profile": {
            "farm_name": "",
            "location":  "",
            "farm_size": ""
        }
    }
    res = db["user"].insert_one(doc)
    return str(res.inserted_id)

def get_user_by_email(email: str):
    return get_db()["user"].find_one({"email": email})

def get_user_by_username(username: str):
    return get_db()["user"].find_one({"username": username})

def get_user_by_id(user_id: str):
    return get_db()["user"].find_one({"_id": ObjectId(user_id)})

def update_profile(user_id: str, profile: dict):
    get_db()["user"].update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {"profile": profile}}
    )


# ═══════════════════════════════════════════════════════════════
#  COLLECTION: history
#  Stores BOTH diagnosis and recommendation events
# ═══════════════════════════════════════════════════════════════

def save_diagnosis_history(user_id: str, data: dict) -> str:
    """
    Saved document shape:
    {
      user_id, type:"diagnosis",
      soil_type, climate_type, field_area, image_path,
      ml_disease, ml_confidence,
      gemini_result,           ← full structured JSON from Gemini
      source,                  ← "ml+gemini" | "gemini_only"
      created_at
    }
    """
    db = get_db()
    doc = {
        "user_id":       user_id,
        "type":          "diagnosis",
        "soil_type":     data.get("soil_type"),
        "climate_type":  data.get("climate_type"),
        "field_area":    data.get("field_area"),
        "image_path":    data.get("image_path"),
        "ml_disease":    data.get("ml_disease"),
        "ml_confidence": data.get("ml_confidence"),
        "gemini_result": data.get("gemini_result"),
        "source":        data.get("source", "gemini_only"),
        "created_at":    datetime.utcnow()
    }
    res = db["history"].insert_one(doc)
    return str(res.inserted_id)

def save_recommendation_history(user_id: str, data: dict) -> str:
    """
    Saved document shape:
    {
      user_id, type:"recommendation",
      soil_type, state, season, area, rainfall,
      top_crops,       ← [{crop, confidence}, ...]
      gemini_plan,     ← full structured JSON from Gemini
      source,
      created_at
    }
    """
    db = get_db()
    doc = {
        "user_id":     user_id,
        "type":        "recommendation",
        "soil_type":   data.get("soil_type"),
        "state":       data.get("state"),
        "season":      data.get("season"),
        "area":        data.get("area"),
        "rainfall":    data.get("rainfall"),
        "top_crops":   data.get("top_crops"),
        "gemini_plan": data.get("gemini_plan"),
        "source":      data.get("source", "gemini_only"),
        "created_at":  datetime.utcnow()
    }
    res = db["history"].insert_one(doc)
    return str(res.inserted_id)

def get_all_history(user_id: str, limit: int = 50):
    """Returns all history (both diagnosis + recommendation) newest first."""
    db = get_db()
    cursor = db["history"].find(
        {"user_id": user_id}
    ).sort("created_at", DESCENDING).limit(limit)
    return _serialize(cursor)

def get_diagnosis_history(user_id: str, limit: int = 20):
    db = get_db()
    cursor = db["history"].find(
        {"user_id": user_id, "type": "diagnosis"}
    ).sort("created_at", DESCENDING).limit(limit)
    return _serialize(cursor)

def get_recommendation_history(user_id: str, limit: int = 20):
    db = get_db()
    cursor = db["history"].find(
        {"user_id": user_id, "type": "recommendation"}
    ).sort("created_at", DESCENDING).limit(limit)
    return _serialize(cursor)


# ═══════════════════════════════════════════════════════════════
#  COLLECTION: result
#  Stores user-bookmarked / saved results
# ═══════════════════════════════════════════════════════════════

def save_result(user_id: str, result_type: str, data: dict) -> str:
    """
    result_type: "diagnosis" | "recommendation"
    data: the full response from the API endpoint
    """
    db = get_db()
    doc = {
        "user_id":     user_id,
        "result_type": result_type,
        "data":        data,
        "created_at":  datetime.utcnow()
    }
    res = db["result"].insert_one(doc)
    return str(res.inserted_id)

def get_saved_results(user_id: str, result_type: str = None):
    db = get_db()
    query = {"user_id": user_id}
    if result_type:
        query["result_type"] = result_type
    cursor = db["result"].find(query).sort("created_at", DESCENDING)
    return _serialize(cursor)

def delete_saved_result(result_id: str, user_id: str) -> bool:
    db = get_db()
    res = db["result"].delete_one({"_id": ObjectId(result_id), "user_id": user_id})
    return res.deleted_count > 0


# ═══════════════════════════════════════════════════════════════
#  DASHBOARD STATS  (for analytics dashboard cards)
# ═══════════════════════════════════════════════════════════════

def get_user_stats(user_id: str) -> dict:
    db = get_db()

    total_diagnoses      = db["history"].count_documents({"user_id": user_id, "type": "diagnosis"})
    total_recommendations= db["history"].count_documents({"user_id": user_id, "type": "recommendation"})
    total_saved          = db["result"].count_documents({"user_id": user_id})

    # Top 5 detected diseases
    dis_pipeline = [
        {"$match": {"user_id": user_id, "type": "diagnosis", "ml_disease": {"$ne": None}}},
        {"$group": {"_id": "$ml_disease", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}}, {"$limit": 5}
    ]
    top_diseases = [{"name": d["_id"], "count": d["count"]}
                    for d in db["history"].aggregate(dis_pipeline)]

    # Top 5 recommended crops
    crop_pipeline = [
        {"$match": {"user_id": user_id, "type": "recommendation"}},
        {"$unwind": "$top_crops"},
        {"$group": {"_id": "$top_crops.crop", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}}, {"$limit": 5}
    ]
    top_crops = [{"name": c["_id"], "count": c["count"]}
                 for c in db["history"].aggregate(crop_pipeline)]

    # Recent 5 activities
    recent = db["history"].find(
        {"user_id": user_id},
        {"type": 1, "created_at": 1, "ml_disease": 1, "top_crops": 1, "source": 1}
    ).sort("created_at", DESCENDING).limit(5)

    recent_list = []
    for doc in recent:
        doc["_id"] = str(doc["_id"])
        doc["created_at"] = doc["created_at"].isoformat()
        recent_list.append(doc)

    return {
        "total_diagnoses":       total_diagnoses,
        "total_recommendations": total_recommendations,
        "total_saved":           total_saved,
        "top_diseases":          top_diseases,
        "top_crops":             top_crops,
        "recent_activity":       recent_list
    }


# ═══════════════════════════════════════════════════════════════
#  HELPER
# ═══════════════════════════════════════════════════════════════

def _serialize(cursor) -> list:
    results = []
    for doc in cursor:
        doc["_id"] = str(doc["_id"])
        if "created_at" in doc:
            doc["created_at"] = doc["created_at"].isoformat()
        results.append(doc)
    return results