import joblib
import numpy as np
from pathlib import Path
from sklearn.ensemble import RandomForestRegressor

MODEL_PATH = (
    Path(__file__).resolve().parent / "models" / "eta_random_forest.joblib"
)

FEATURE_COLUMNS = [
    "distance_km",
    "speed_kmh",
    "hour",
    "day_of_week",
    "traffic_factor",
]


class ETAEstimator:

    def __init__(self):
        self.model = RandomForestRegressor(
            n_estimators=100,
            max_depth=12,
            random_state=42,
            n_jobs=-1
        )
        self.is_trained = False

        # जर आधीच trained model file असेल तर आपोआप load कर
        if MODEL_PATH.exists():
            try:
                self.load()
            except Exception:
                self.is_trained = False

    def train(self, X, y):
        X_arr = np.asarray(X, dtype=float)
        y_arr = np.asarray(y, dtype=float)

        if len(X_arr) < 10:
            raise ValueError("At least 10 training records are required.")

        self.model.fit(X_arr, y_arr)
        self.is_trained = True

    def _rule_based_predict(self, distance_km, speed_kmh, traffic_factor):
        """ML model नसेल तर वापरायचा सोपा fallback formula"""
        safe_speed = max(float(speed_kmh), 5.0)
        base_minutes = (float(distance_km) / safe_speed) * 60.0
        factor = float(traffic_factor) if traffic_factor else 1.0
        return round(max(0.0, base_minutes * factor), 2)

    def predict(self, distance_km, speed_kmh, hour, day_of_week, traffic_factor):
        if distance_km < 0 or speed_kmh <= 0:
            raise ValueError(
                "Distance must be non-negative and speed must be positive."
            )

        if self.is_trained:
            features = [[
                float(distance_km),
                float(speed_kmh),
                float(hour),
                float(day_of_week),
                float(traffic_factor),
            ]]
            prediction = self.model.predict(features)[0]
            return round(max(0.0, float(prediction)), 2)

        return self._rule_based_predict(distance_km, speed_kmh, traffic_factor)

    def save(self):
        if not self.is_trained:
            raise RuntimeError("Cannot save an untrained model.")
        MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
        joblib.dump(self.model, MODEL_PATH)

    def load(self):
        if not MODEL_PATH.exists():
            raise FileNotFoundError("Trained ETA model file not found.")
        self.model = joblib.load(MODEL_PATH)
        self.is_trained = True


eta_estimator = ETAEstimator()