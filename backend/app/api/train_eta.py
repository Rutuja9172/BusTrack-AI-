import sys
from pathlib import Path
import numpy as np

sys.path.append(str(Path(__file__).resolve().parent))

from app.ml.eta_model import eta_estimator

rng = np.random.default_rng(42)
n = 300

distance_km = rng.uniform(1, 40, n)
speed_kmh = rng.uniform(10, 60, n)
hour = rng.integers(6, 23, n)
day_of_week = rng.integers(0, 7, n)
traffic_factor = rng.uniform(1.0, 2.0, n)

# Approximate travel time in minutes
y = (distance_km / speed_kmh) * 60 * traffic_factor + rng.normal(0, 1.5, n)
y = np.maximum(y, 1.0)

X = np.column_stack([distance_km, speed_kmh, hour, day_of_week, traffic_factor])

print("Training ETA model on", len(X), "records...")
eta_estimator.train(X, y)
eta_estimator.save()
print("✅ Saved model to app/ml/models/eta_random_forest.joblib")

print("Test prediction (5km, 30km/h, 14h, day 3, traffic 1.2):",
      eta_estimator.predict(5, 30, 14, 3, 1.2))