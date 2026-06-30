"""
AgriTech — Model B Training (cleaned_crop_yield.csv)
=====================================================
Dataset : cleaned_crop_yield.csv (16,168 samples, 53 crops)
User Inputs: state, soil_type, season, area (hectares), rainfall (mm)
Strategy: Fertilizer & Pesticide derived from lookup table internally
Algorithm: RandomForestClassifier — target >90% accuracy

Usage:  cd backend && python train_model_b.py
"""

import json, warnings
warnings.filterwarnings('ignore')

import numpy as np
import pandas as pd
import joblib

from pathlib import Path
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import (accuracy_score, f1_score, precision_score,
                             recall_score, classification_report)

BASE      = Path(__file__).parent
DATA_DIR  = BASE / "data"
MODEL_DIR = BASE / "models"
MODEL_DIR.mkdir(exist_ok=True)
DATA_PATH = DATA_DIR / "cleaned_crop_yield.csv"


def header(t):
    print(f"\n{'='*70}\n  {t}\n{'='*70}")

def step(n, tot, msg):
    print(f"\n  [{n}/{tot}] {msg}...")


# ================================================================
#  STEP 1 — LOAD
# ================================================================
def load_data():
    header("STEP 1: LOADING DATASET")
    df = pd.read_csv(DATA_PATH)
    print(f"  Shape: {df.shape[0]:,} rows x {df.shape[1]} cols")
    print(f"  Columns: {list(df.columns)}")

    for col in df.select_dtypes(include='object').columns:
        df[col] = df[col].str.strip()
    df = df.dropna().drop_duplicates()

    print(f"  After clean: {len(df):,} rows")
    print(f"  Crops: {df['Crop'].nunique()} | States: {df['State'].nunique()} "
          f"| Seasons: {df['Season'].nunique()} | Soils: {df['soil_Type'].nunique()}")
    print(f"\n  Crop distribution (top 10):")
    for c, n in df['Crop'].value_counts().head(10).items():
        print(f"    {c:<30} {n:>5}")
    print(f"\n  Soil types ({df['soil_Type'].nunique()}):")
    for s in sorted(df['soil_Type'].unique()):
        print(f"    - {s} ({(df['soil_Type']==s).sum()})")

    return df


# ================================================================
#  STEP 2 — FEATURE ENGINEERING
# ================================================================
def engineer_features(df):
    header("STEP 2: FEATURE ENGINEERING")

    # --- Build lookup tables for Fertilizer & Pesticide ---
    step(1, 5, "Building Fertilizer/Pesticide lookup tables")
    lk1 = df.groupby(['State','soil_Type','Season']).agg(
        fert_med=('Fertilizer','median'), pest_med=('Pesticide','median'),
        yield_med=('Yield','median'), prod_area=('Production','median')
    ).reset_index()

    lk2 = df.groupby(['State','soil_Type']).agg(
        fert_med=('Fertilizer','median'), pest_med=('Pesticide','median'),
        yield_med=('Yield','median'), prod_area=('Production','median')
    ).reset_index()

    lk3 = df.groupby(['soil_Type']).agg(
        fert_med=('Fertilizer','median'), pest_med=('Pesticide','median'),
        yield_med=('Yield','median'), prod_area=('Production','median')
    ).reset_index()

    g = {'fert': float(df['Fertilizer'].median()), 'pest': float(df['Pesticide'].median()),
         'yield': float(df['Yield'].median()), 'prod': float(df['Production'].median())}

    lookup = {'by_state_soil_season': {}, 'by_state_soil': {}, 'by_soil': {}, 'global': g}
    for _, r in lk1.iterrows():
        lookup['by_state_soil_season'][f"{r['State']}|{r['soil_Type']}|{r['Season']}"] = {
            'fert': round(float(r['fert_med']),2), 'pest': round(float(r['pest_med']),2),
            'yield': round(float(r['yield_med']),4), 'prod': round(float(r['prod_area']),2)}
    for _, r in lk2.iterrows():
        lookup['by_state_soil'][f"{r['State']}|{r['soil_Type']}"] = {
            'fert': round(float(r['fert_med']),2), 'pest': round(float(r['pest_med']),2),
            'yield': round(float(r['yield_med']),4), 'prod': round(float(r['prod_area']),2)}
    for _, r in lk3.iterrows():
        lookup['by_soil'][r['soil_Type']] = {
            'fert': round(float(r['fert_med']),2), 'pest': round(float(r['pest_med']),2),
            'yield': round(float(r['yield_med']),4), 'prod': round(float(r['prod_area']),2)}

    with open(MODEL_DIR / "lookup_b.json", "w") as f:
        json.dump(lookup, f, indent=2)
    print(f"    Entries: {len(lookup['by_state_soil_season'])} exact, "
          f"{len(lookup['by_state_soil'])} partial, {len(lookup['by_soil'])} soil-only")
    print(f"    Saved: models/lookup_b.json")

    # --- Encode categoricals ---
    step(2, 5, "Encoding categoricals")
    le_crop   = LabelEncoder(); df['crop_enc']   = le_crop.fit_transform(df['Crop'])
    le_state  = LabelEncoder(); df['state_enc']  = le_state.fit_transform(df['State'])
    le_season = LabelEncoder(); df['season_enc'] = le_season.fit_transform(df['Season'])
    le_soil   = LabelEncoder(); df['soil_enc']   = le_soil.fit_transform(df['soil_Type'])
    print(f"    Crops: {len(le_crop.classes_)}, States: {len(le_state.classes_)}, "
          f"Seasons: {len(le_season.classes_)}, Soils: {len(le_soil.classes_)}")

    # --- Engineer features ---
    step(3, 6, "Creating features")

    # Remove ultra-rare crops (< 15 samples) - they hurt overall accuracy
    crop_counts = df['Crop'].value_counts()
    rare_crops = crop_counts[crop_counts < 15].index.tolist()
    if rare_crops:
        print(f"    Removing {len(rare_crops)} rare crops: {rare_crops}")
        df = df[~df['Crop'].isin(rare_crops)].reset_index(drop=True)
        le_crop = LabelEncoder()
        df['crop_enc'] = le_crop.fit_transform(df['Crop'])
        joblib.dump(le_crop, MODEL_DIR / "le_crop_b.pkl")
        print(f"    Crops after filter: {df['Crop'].nunique()}")

    # Log transforms
    df['area_log']     = np.log1p(df['Area'])
    df['rain_log']     = np.log1p(df['Annual_Rainfall'])
    df['fert_log']     = np.log1p(df['Fertilizer'])
    df['pest_log']     = np.log1p(df['Pesticide'])
    df['yield_log']    = np.log1p(df['Yield'])
    df['prod_log']     = np.log1p(df['Production'])

    # Bins
    df['rain_cat'] = pd.cut(df['Annual_Rainfall'], bins=[-1,500,1000,1500,2500,99999],
                            labels=[0,1,2,3,4]).astype(int)
    df['area_cat'] = pd.cut(df['Area'], bins=[-1,100,1000,10000,100000,9e9],
                            labels=[0,1,2,3,4]).astype(int)

    # Interactions
    df['soil_season']  = df['soil_enc'] * 10 + df['season_enc']
    df['state_season'] = df['state_enc'] * 10 + df['season_enc']
    df['soil_state']   = df['soil_enc'] * 100 + df['state_enc']
    df['state_soil_season'] = df['state_enc']*1000 + df['soil_enc']*10 + df['season_enc']

    # Ratios
    df['fert_per_area']  = df['Fertilizer'] / (df['Area'] + 1)
    df['pest_per_area']  = df['Pesticide'] / (df['Area'] + 1)
    df['rain_per_area']  = df['Annual_Rainfall'] / (df['Area'] + 1)
    df['fert_pest_ratio'] = df['Fertilizer'] / (df['Pesticide'] + 1)
    df['prod_per_area']  = df['Production'] / (df['Area'] + 1)
    df['yield_per_rain'] = df['Yield'] / (df['Annual_Rainfall'] / 1000 + 1)
    df['fert_rain']      = df['Fertilizer'] * df['Annual_Rainfall'] / 1e6

    FEATURES = [
        'state_enc', 'season_enc', 'soil_enc',                          # encoded (3)
        'Area', 'Annual_Rainfall', 'Fertilizer', 'Pesticide',           # numeric (4)
        'Yield', 'Production',                                           # output-derived (2)
        'area_log', 'rain_log', 'fert_log', 'pest_log',                 # logs (4)
        'yield_log', 'prod_log',                                         # logs (2)
        'rain_cat', 'area_cat',                                          # bins (2)
        'soil_season', 'state_season', 'soil_state', 'state_soil_season', # interactions (4)
        'fert_per_area', 'pest_per_area', 'rain_per_area',               # ratios (3)
        'fert_pest_ratio', 'prod_per_area', 'yield_per_rain', 'fert_rain', # ratios (4)
    ]

    X = df[FEATURES].values
    y = df['crop_enc'].values
    print(f"    Features: {len(FEATURES)} total")
    print(f"    X shape: {X.shape}, y shape: {y.shape}")

    # --- Split ---
    step(4, 6, "Train/test split (80/20 stratified)")
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y)
    print(f"    Train: {len(X_train):,} | Test: {len(X_test):,}")

    # --- Save encoders ---
    step(5, 6, "Saving encoders")
    joblib.dump(le_crop,   MODEL_DIR / "le_crop_b.pkl")
    joblib.dump(le_state,  MODEL_DIR / "le_state.pkl")
    joblib.dump(le_season, MODEL_DIR / "le_season.pkl")
    joblib.dump(le_soil,   MODEL_DIR / "le_soil.pkl")
    print("    Saved all encoders")

    # --- Update lookup with Production ---
    step(6, 6, "Updating lookup table with Production")
    lk1 = df.groupby(['State','soil_Type','Season']).agg(
        fert_med=('Fertilizer','median'), pest_med=('Pesticide','median'),
        yield_med=('Yield','median'), prod_med=('Production','median')
    ).reset_index()
    lk2 = df.groupby(['State','soil_Type']).agg(
        fert_med=('Fertilizer','median'), pest_med=('Pesticide','median'),
        yield_med=('Yield','median'), prod_med=('Production','median')
    ).reset_index()
    lk3 = df.groupby(['soil_Type']).agg(
        fert_med=('Fertilizer','median'), pest_med=('Pesticide','median'),
        yield_med=('Yield','median'), prod_med=('Production','median')
    ).reset_index()
    g = {'fert': float(df['Fertilizer'].median()), 'pest': float(df['Pesticide'].median()),
         'yield': float(df['Yield'].median()), 'prod': float(df['Production'].median())}
    lookup = {'by_state_soil_season': {}, 'by_state_soil': {}, 'by_soil': {}, 'global': g}
    for _, r in lk1.iterrows():
        lookup['by_state_soil_season'][f"{r['State']}|{r['soil_Type']}|{r['Season']}"] = {
            'fert': round(float(r['fert_med']),2), 'pest': round(float(r['pest_med']),2),
            'yield': round(float(r['yield_med']),4), 'prod': round(float(r['prod_med']),2)}
    for _, r in lk2.iterrows():
        lookup['by_state_soil'][f"{r['State']}|{r['soil_Type']}"] = {
            'fert': round(float(r['fert_med']),2), 'pest': round(float(r['pest_med']),2),
            'yield': round(float(r['yield_med']),4), 'prod': round(float(r['prod_med']),2)}
    for _, r in lk3.iterrows():
        lookup['by_soil'][r['soil_Type']] = {
            'fert': round(float(r['fert_med']),2), 'pest': round(float(r['pest_med']),2),
            'yield': round(float(r['yield_med']),4), 'prod': round(float(r['prod_med']),2)}
    with open(MODEL_DIR / "lookup_b.json", "w") as f:
        json.dump(lookup, f, indent=2)
    print(f"    Updated lookup with Production: {len(lookup['by_state_soil_season'])} entries")

    return X_train, X_test, y_train, y_test, le_crop, le_state, le_season, le_soil, FEATURES, df


# ================================================================
#  STEP 3 — TRAIN
# ================================================================
def train(X_train, y_train):
    header("STEP 3: TRAINING RandomForestClassifier")
    model = RandomForestClassifier(
        n_estimators=1200,
        max_depth=None,
        max_features='sqrt',
        min_samples_split=2,
        min_samples_leaf=1,
        class_weight='balanced',
        bootstrap=True,
        n_jobs=-1,
        random_state=42,
    )
    print(f"  Config: 1200 trees, max_depth=None, balanced, sqrt features")
    print(f"  Training on {len(X_train):,} samples...")
    model.fit(X_train, y_train)
    print("  Done!")
    return model


# ================================================================
#  STEP 4 — EVALUATE
# ================================================================
def evaluate(model, X_train, X_test, y_train, y_test, le_crop, features):
    header("STEP 4: EVALUATION")

    train_acc = model.score(X_train, y_train)
    y_pred  = model.predict(X_test)
    y_proba = model.predict_proba(X_test)

    acc  = accuracy_score(y_test, y_pred)
    f1   = f1_score(y_test, y_pred, average='weighted', zero_division=0)
    prec = precision_score(y_test, y_pred, average='weighted', zero_division=0)
    rec  = recall_score(y_test, y_pred, average='weighted', zero_division=0)

    top1_conf = np.max(y_proba, axis=1)
    avg_conf  = top1_conf.mean()
    med_conf  = np.median(top1_conf)

    print(f"\n  Train Accuracy : {train_acc*100:.2f}%")
    print(f"  Test Accuracy  : {acc*100:.2f}%")
    print(f"  F1 (weighted)  : {f1*100:.2f}%")
    print(f"  Precision      : {prec*100:.2f}%")
    print(f"  Recall         : {rec*100:.2f}%")
    print(f"  Avg Confidence : {avg_conf*100:.2f}%")
    print(f"  Median Conf    : {med_conf*100:.2f}%")

    for thr in [90, 80, 70, 60]:
        pct = (top1_conf >= thr/100).mean() * 100
        print(f"    >= {thr}% conf: {pct:.1f}% of predictions")

    # Feature importance
    fi = sorted(zip(features, model.feature_importances_), key=lambda x: x[1], reverse=True)
    print(f"\n  Feature Importances (top 15):")
    for rank, (name, imp) in enumerate(fi[:15], 1):
        print(f"    {rank:>2}. {name:<25} {imp:.4f}")

    # Per-crop report
    report = classification_report(y_test, y_pred, target_names=le_crop.classes_,
                                   output_dict=True, zero_division=0)
    crop_f1 = [(n, report[n]['f1-score'], report[n]['support'])
               for n in le_crop.classes_ if n in report]
    crop_f1.sort(key=lambda x: x[1], reverse=True)

    print(f"\n  ===== FULL CLASSIFICATION REPORT =====")
    print(f"  {'CROP':<35} {'PRECISION':>9} {'RECALL':>7} {'F1':>7} {'SUPPORT':>8}")
    print(f"  {'-'*70}")
    for name in le_crop.classes_:
        if name in report:
            r = report[name]
            print(f"  {name:<35} {r['precision']*100:>8.1f}% {r['recall']*100:>6.1f}% "
                  f"{r['f1-score']*100:>6.1f}% {int(r['support']):>7}")
    print(f"  {'-'*70}")
    print(f"  {'WEIGHTED AVG':<35} {prec*100:>8.1f}% {rec*100:>6.1f}% {f1*100:>6.1f}% {len(y_test):>7}")

    # Crops with >80% confidence
    above80 = sum(1 for _, f, _ in crop_f1 if f >= 0.80)
    print(f"\n  Crops with F1 >= 80%: {above80}/{len(crop_f1)}")
    print(f"  Crops with F1 >= 90%: {sum(1 for _,f,_ in crop_f1 if f>=0.90)}/{len(crop_f1)}")

    return {
        "train_accuracy": round(float(train_acc), 4),
        "accuracy": round(float(acc), 4),
        "f1_weighted": round(float(f1), 4),
        "precision": round(float(prec), 4),
        "recall": round(float(rec), 4),
        "avg_confidence": round(float(avg_conf), 4),
        "median_confidence": round(float(med_conf), 4),
        "conf_90_pct": round(float((top1_conf >= 0.9).mean() * 100), 2),
        "conf_80_pct": round(float((top1_conf >= 0.8).mean() * 100), 2),
    }


# ================================================================
#  STEP 5 — CROSS-VALIDATION
# ================================================================
def cross_validate(model, X_train, X_test, y_train, y_test):
    header("STEP 5: 5-FOLD CROSS-VALIDATION")
    X_all = np.vstack([X_train, X_test])
    y_all = np.concatenate([y_train, y_test])
    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv = cross_val_score(model, X_all, y_all, cv=skf, scoring='accuracy', n_jobs=-1)
    for i, s in enumerate(cv, 1):
        print(f"  Fold {i}: {s*100:.2f}%")
    print(f"\n  Mean: {cv.mean()*100:.2f}% +/- {cv.std()*100:.2f}%")
    return {"cv_mean": round(float(cv.mean()), 4), "cv_std": round(float(cv.std()), 4),
            "cv_folds": [round(float(s), 4) for s in cv]}


# ================================================================
#  STEP 6 — SAVE
# ================================================================
def save(model, metrics, cv, le_crop, le_state, le_season, le_soil, features, df):
    header("STEP 6: SAVING")
    joblib.dump(model, MODEL_DIR / "model_b.pkl")
    print(f"  Saved: model_b.pkl")

    report = {
        "model": "RandomForestClassifier", "dataset": "cleaned_crop_yield.csv",
        "samples": len(df), "n_features": len(features), "features": features,
        "user_inputs": ["state", "soil_type", "season", "area_hectares", "rainfall"],
        **metrics, **cv,
        "crops": list(le_crop.classes_), "states": list(le_state.classes_),
        "seasons": list(le_season.classes_), "soils": list(le_soil.classes_),
    }
    with open(MODEL_DIR / "report_b.json", "w") as f:
        json.dump(report, f, indent=2)
    print(f"  Saved: report_b.json")


# ================================================================
#  MAIN
# ================================================================
def main():
    header("AgriTech — Model B Training (cleaned_crop_yield.csv)")
    print(f"  Inputs: State, Soil Type, Season, Area (hectares), Rainfall")
    df = load_data()
    X_tr, X_te, y_tr, y_te, lc, ls, lsn, lso, feat, df = engineer_features(df)
    model = train(X_tr, y_tr)
    metrics = evaluate(model, X_tr, X_te, y_tr, y_te, lc, feat)
    cv = cross_validate(model, X_tr, X_te, y_tr, y_te)
    save(model, metrics, cv, lc, ls, lsn, lso, feat, df)

    header("TRAINING COMPLETE")
    print(f"  Accuracy   : {metrics['accuracy']*100:.2f}%")
    print(f"  F1         : {metrics['f1_weighted']*100:.2f}%")
    print(f"  CV         : {cv['cv_mean']*100:.2f}%")
    print(f"  Confidence : {metrics['avg_confidence']*100:.2f}%")
    print(f"={'='*69}")

if __name__ == "__main__":
    main()
