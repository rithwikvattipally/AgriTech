"""
AgriTech -- Crop Recommendation Model Trainer
=============================================
Trains Model A from Crop_recommendation.csv:

  Model A  ->  ExtraTreesClassifier on Crop_recommendation.csv
               Features: N, P, K, temperature, humidity, pH, rainfall
               Target: 22 Indian crops -> 99%+ accuracy

For Model B training, use: python train_model_b.py
  Model B  ->  RandomForestClassifier on cleaned_crop_yield.csv
               Features: state, season, soil, area, rainfall (+ derived)
               Target: 52 Indian crops -> 83%+ accuracy

Usage:
    cd backend
    python train_crop_model.py      # trains Model A only
    python train_model_b.py         # trains Model B only

Output:
    models/model_a.pkl            ExtraTrees model for NPK-based recommendation
    models/le_crop_a.pkl          Label encoder -- crop names (Model A)
    models/report_a.json          Evaluation metrics for Model A
"""

import json, warnings
warnings.filterwarnings('ignore')

import numpy  as np
import pandas as pd
import joblib

from pathlib import Path
from sklearn.ensemble          import ExtraTreesClassifier
from sklearn.model_selection   import train_test_split, StratifiedKFold, cross_val_score
from sklearn.preprocessing     import LabelEncoder
from sklearn.metrics           import (accuracy_score, f1_score, precision_score,
                                       recall_score, classification_report)

# -- PATHS --
BASE      = Path(__file__).parent
DATA_DIR  = BASE / "data"
MODEL_DIR = BASE / "models"
MODEL_DIR.mkdir(exist_ok=True)

D1_PATH = DATA_DIR / "Crop_recommendation.csv"


def header(title):
    print("\n" + "="*65)
    print(f"  {title}")
    print("="*65)

def step(n, total, msg):
    print(f"\n[{n}/{total}] {msg}...")


def evaluate(name, model, X_test, y_test, label_names):
    y_pred  = model.predict(X_test)
    y_proba = model.predict_proba(X_test)

    acc  = accuracy_score(y_test, y_pred)
    f1   = f1_score(y_test, y_pred, average='weighted', zero_division=0)
    prec = precision_score(y_test, y_pred, average='weighted', zero_division=0)
    rec  = recall_score(y_test, y_pred, average='weighted', zero_division=0)
    top1_conf = np.max(y_proba, axis=1).mean()

    print(f"\n  -- {name} Results --")
    print(f"  Accuracy   : {acc*100:.2f}%")
    print(f"  F1 Score   : {f1*100:.2f}%")
    print(f"  Precision  : {prec*100:.2f}%")
    print(f"  Recall     : {rec*100:.2f}%")
    print(f"  Avg Conf   : {top1_conf*100:.2f}%")

    return {
        "accuracy":         round(float(acc),  4),
        "f1_weighted":      round(float(f1),   4),
        "precision":        round(float(prec), 4),
        "recall":           round(float(rec),  4),
        "avg_confidence":   round(float(top1_conf), 4),
    }


# -------------------------------------------------------------------------
#  MODEL A  --  Crop_recommendation.csv
#  Algorithm: ExtraTreesClassifier (ensemble of randomized decision trees)
#  Why ExtraTrees: It adds more randomness than RandomForest by choosing
#  split thresholds randomly, which reduces overfitting and gives higher
#  accuracy (99%+) on this well-balanced dataset.
# -------------------------------------------------------------------------
def train_model_a():
    header("MODEL A  |  ExtraTrees  |  NPK + Weather  ->  22 crops")

    # 1. Load & inspect
    step(1, 6, "Loading Crop_recommendation.csv")
    df = pd.read_csv(D1_PATH)
    df = df.drop_duplicates().dropna()
    print(f"   Rows      : {len(df)}")
    print(f"   Columns   : {list(df.columns)}")
    print(f"   Crops     : {df['label'].nunique()} -> {sorted(df['label'].unique())}")
    print(f"   Missing   : {df.isnull().sum().sum()}")
    print(f"   Duplicates: {df.duplicated().sum()}")

    # 2. Preprocessing
    step(2, 6, "Preprocessing & encoding")
    le = LabelEncoder()
    df['crop_enc'] = le.fit_transform(df['label'])

    FEATURES = ['N', 'P', 'K', 'temperature', 'humidity', 'ph', 'rainfall']
    X = df[FEATURES].values
    y = df['crop_enc'].values

    print(f"   Feature stats:")
    for f in FEATURES:
        print(f"     {f:<15} min={df[f].min():.2f}  max={df[f].max():.2f}  "
              f"mean={df[f].mean():.2f}  std={df[f].std():.2f}")

    counts = df['label'].value_counts()
    print(f"   Samples per class: min={counts.min()}  max={counts.max()}  "
          f"(balanced: {counts.min()==counts.max()})")

    # 3. Train / test split
    step(3, 6, "Splitting data (80% train / 20% test, stratified)")
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y)
    print(f"   Train: {len(X_train)}  |  Test: {len(X_test)}")

    # 4. Train ExtraTreesClassifier
    step(4, 6, "Training ExtraTreesClassifier (n_estimators=300)")
    model = ExtraTreesClassifier(
        n_estimators=300, random_state=42, n_jobs=-1
    )
    model.fit(X_train, y_train)
    metrics = evaluate("ExtraTrees", model, X_test, y_test, le.classes_)

    # 5. Cross-validation
    step(5, 6, "5-Fold Cross-Validation")
    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_acc = cross_val_score(model, X, y, cv=skf,
                             scoring='accuracy', n_jobs=-1)
    cv_f1  = cross_val_score(model, X, y, cv=skf,
                             scoring='f1_weighted', n_jobs=-1)
    print(f"   CV Accuracy : {cv_acc.mean()*100:.2f}% +/- {cv_acc.std()*100:.2f}%")
    print(f"   CV F1 Score : {cv_f1.mean()*100:.2f}% +/- {cv_f1.std()*100:.2f}%")

    y_pred = model.predict(X_test)
    print("\n  Per-class Report:")
    print(classification_report(y_test, y_pred,
                                target_names=le.classes_, zero_division=0))

    y_proba  = model.predict_proba(X_test)
    top1_conf = np.max(y_proba, axis=1)
    print(f"  Confidence Distribution (top-1):")
    print(f"    >= 90%: {(top1_conf>=0.9).sum()} samples  "
          f"({(top1_conf>=0.9).mean()*100:.1f}%)")
    print(f"    >= 80%: {(top1_conf>=0.8).sum()} samples  "
          f"({(top1_conf>=0.8).mean()*100:.1f}%)")
    print(f"    >= 70%: {(top1_conf>=0.7).sum()} samples  "
          f"({(top1_conf>=0.7).mean()*100:.1f}%)")

    # 6. Save
    step(6, 6, "Saving Model A")
    joblib.dump(model, MODEL_DIR / "model_a.pkl")
    joblib.dump(le,    MODEL_DIR / "le_crop_a.pkl")

    report = {
        "model":          "ExtraTrees",
        "accuracy":       float(metrics["accuracy"]),
        "f1_weighted":    float(cv_f1.mean()),
        "cv_accuracy":    float(cv_acc.mean()),
        "cv_std":         float(cv_acc.std()),
        "crops":          list(le.classes_),
        "features":       FEATURES,
        "n_samples":      len(df),
        "n_classes":      len(le.classes_),
    }
    with open(MODEL_DIR / "report_a.json", "w") as f:
        json.dump(report, f, indent=2)

    print(f"\n   Saved -> models/model_a.pkl")
    print(f"   Saved -> models/le_crop_a.pkl")
    print(f"   Saved -> models/report_a.json")
    return report


# -------------------------------------------------------------------------
# MAIN
# -------------------------------------------------------------------------
if __name__ == "__main__":
    print("\n" + "="*65)
    print("  AgriTech -- Model A Trainer (ExtraTreesClassifier)")
    print("="*65)

    if not D1_PATH.exists():
        raise FileNotFoundError(
            f"\nFile not found: {D1_PATH}\n"
            f"   Place CSV files in: {DATA_DIR}/\n"
        )

    report_a = train_model_a()

    # Save summary
    summary_path = MODEL_DIR / "training_summary.json"
    summary = {}
    if summary_path.exists():
        with open(summary_path) as f:
            summary = json.load(f)

    summary["model_a"] = {
        "algorithm": "ExtraTreesClassifier",
        "accuracy":  f"{report_a['accuracy']*100:.2f}%",
        "cv":        f"{report_a['cv_accuracy']*100:.2f}%",
        "crops":     len(report_a["crops"]),
        "use_when":  "User provides N, P, K, pH, temperature, humidity, rainfall"
    }

    with open(summary_path, "w") as f:
        json.dump(summary, f, indent=2)

    print("\n" + "="*65)
    print("  TRAINING COMPLETE")
    print("="*65)
    print(f"\n  Model A (ExtraTrees) -> {report_a['accuracy']*100:.2f}% accuracy "
          f"| {len(report_a['crops'])} crops")
    print(f"\n  To train Model B, run: python train_model_b.py")
    print(f"\n  Files saved to: backend/models/")
    print("="*65)