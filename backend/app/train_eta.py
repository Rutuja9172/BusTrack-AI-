import sys
from pathlib import Path
import numpy as np
import pandas as pd

sys.path.append(str(Path(__file__).resolve().parent))

from app.ml.eta_model import eta_estimator, FEATURE_COLUMNS

# Synthetic historical bus journey data (for demo/training)
rng = np.random.default_rng(42)
n = 200

distance_km = rng.uniform(1, 40, n)
speed_kmh = rng.uniform(10, 60, n)
hour = rng.integers(6, 23, n)
day_of_week = rng.integers(0, 7, n)
traffic_factor = rng.uniform(1.0, 2.0, n)

# Approximate travel time in minutes
y = (distance_km / speed_kmh) * 60 * traffic_factor + rng.normal(0, 1.5, n)
y = np.maximum(y, 1.0)

df = pd.DataFrame({
    "distance_km": distance_km,
    "speed_kmh": speed_kmh,
    "hour": hour,
    "day_of_week": day_of_week,
    "traffic_factor": traffic_factor,
    "travel_time_min": y
})

print("Training ETA model on", len(df), "records...")
eta_estimator.train(df[FEATURE_COLUMNS], df["travel_time_min"])
eta_estimator.save()
print("✅ Saved model to app/ml/models/eta_random_forest.joblib")

# Quick test
print("Test prediction (5km, 30km/h, 14h, day 3, traffic 1.2):",
      eta_estimator.predict(5, 30, 14, 3, 1.2))