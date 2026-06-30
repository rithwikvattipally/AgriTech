import pandas as pd
from pathlib import Path
from functools import lru_cache

DATA_PATH = Path(__file__).parent / "data" / "icrisat.csv"

@lru_cache(maxsize=1)
def _load_icrisat():
    df = pd.read_csv(str(DATA_PATH))
    df.columns = df.columns.str.strip()
    return df

CROP_COLUMN_MAP = {
    "Rice":             ("RICE AREA (1000 ha)", "RICE PRODUCTION (1000 tons)", "RICE YIELD (Kg per ha)"),
    "Wheat":            ("WHEAT AREA (1000 ha)", "WHEAT PRODUCTION (1000 tons)", "WHEAT YIELD (Kg per ha)"),
    "Maize":            ("MAIZE AREA (1000 ha)", "MAIZE PRODUCTION (1000 tons)", "MAIZE YIELD (Kg per ha)"),
    "Sorghum":          ("SORGHUM AREA (1000 ha)", "SORGHUM PRODUCTION (1000 tons)", "SORGHUM YIELD (Kg per ha)"),
    "Pearl Millet":     ("PEARL MILLET AREA (1000 ha)", "PEARL MILLET PRODUCTION (1000 tons)", "PEARL MILLET YIELD (Kg per ha)"),
    "Chickpea":         ("CHICKPEA AREA (1000 ha)", "CHICKPEA PRODUCTION (1000 tons)", "CHICKPEA YIELD (Kg per ha)"),
    "Pigeonpea":        ("PIGEONPEA AREA (1000 ha)", "PIGEONPEA PRODUCTION (1000 tons)", "PIGEONPEA YIELD (Kg per ha)"),
    "Groundnut":        ("GROUNDNUT AREA (1000 ha)", "GROUNDNUT PRODUCTION (1000 tons)", "GROUNDNUT YIELD (Kg per ha)"),
    "Sugarcane":        ("SUGARCANE AREA (1000 ha)", "SUGARCANE PRODUCTION (1000 tons)", "SUGARCANE YIELD (Kg per ha)"),
    "Cotton":           ("COTTON AREA (1000 ha)", "COTTON PRODUCTION (1000 tons)", "COTTON YIELD (Kg per ha)"),
    "Soyabean":         ("SOYABEAN AREA (1000 ha)", "SOYABEAN PRODUCTION (1000 tons)", "SOYABEAN YIELD (Kg per ha)"),
    "Sunflower":        ("SUNFLOWER AREA (1000 ha)", "SUNFLOWER PRODUCTION (1000 tons)", "SUNFLOWER YIELD (Kg per ha)"),
}

def get_available_crops():
    return list(CROP_COLUMN_MAP.keys())

def get_available_states():
    df = _load_icrisat()
    return sorted(df["State Name"].dropna().unique().tolist())

def get_yield_trend(state: str, crop: str, year_from: int = 2000, year_to: int = 2017):
    """Yield trend over years for a crop in a state."""
    df = _load_icrisat()
    if crop not in CROP_COLUMN_MAP:
        return []
    _, _, yield_col = CROP_COLUMN_MAP[crop]
    filtered = df[
        (df["State Name"] == state) &
        (df["Year"] >= year_from) &
        (df["Year"] <= year_to)
    ].groupby("Year")[yield_col].mean().reset_index()
    filtered.columns = ["year", "yield"]
    filtered = filtered.dropna()
    return filtered.to_dict(orient="records")

def get_production_by_state(crop: str, year: int = 2015):
    """Production comparison across all states for a crop in a year."""
    df = _load_icrisat()
    if crop not in CROP_COLUMN_MAP:
        return []
    _, prod_col, _ = CROP_COLUMN_MAP[crop]
    filtered = df[df["Year"] == year].groupby("State Name")[prod_col].sum().reset_index()
    filtered.columns = ["state", "production"]
    filtered = filtered[filtered["production"] > 0].sort_values("production", ascending=False)
    return filtered.to_dict(orient="records")

def get_area_vs_yield(state: str, crop: str):
    """Area vs yield correlation data."""
    df = _load_icrisat()
    if crop not in CROP_COLUMN_MAP:
        return []
    area_col, _, yield_col = CROP_COLUMN_MAP[crop]
    filtered = df[df["State Name"] == state][["Year", area_col, yield_col]].dropna()
    filtered.columns = ["year", "area", "yield"]
    filtered = filtered[filtered["area"] > 0]
    return filtered.to_dict(orient="records")

def get_multi_crop_comparison(state: str, year_from: int = 2010, year_to: int = 2017):
    """Compare all crops' yield in a state over a period."""
    df = _load_icrisat()
    filtered = df[(df["State Name"] == state) & (df["Year"] >= year_from) & (df["Year"] <= year_to)]
    result = []
    for crop, (_, _, yield_col) in CROP_COLUMN_MAP.items():
        if yield_col in filtered.columns:
            avg_yield = filtered[yield_col].mean()
            if not np.isnan(avg_yield) and avg_yield > 0:
                result.append({"crop": crop, "avg_yield": round(float(avg_yield), 2)})
    result.sort(key=lambda x: x["avg_yield"], reverse=True)
    return result

def get_top_states_for_crop(crop: str, year: int = 2015):
    """Top 5 states for a crop by yield."""
    df = _load_icrisat()
    if crop not in CROP_COLUMN_MAP:
        return []
    _, _, yield_col = CROP_COLUMN_MAP[crop]
    filtered = df[df["Year"] == year].groupby("State Name")[yield_col].mean().reset_index()
    filtered.columns = ["state", "avg_yield"]
    filtered = filtered[filtered["avg_yield"] > 0].sort_values("avg_yield", ascending=False).head(5)
    return filtered.to_dict(orient="records")

def get_national_trend(crop: str):
    """National average yield trend for a crop."""
    df = _load_icrisat()
    if crop not in CROP_COLUMN_MAP:
        return []
    _, _, yield_col = CROP_COLUMN_MAP[crop]
    trend = df.groupby("Year")[yield_col].mean().reset_index()
    trend.columns = ["year", "national_avg_yield"]
    trend = trend.dropna()
    return trend.to_dict(orient="records")
