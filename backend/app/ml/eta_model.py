
import joblib
import numpy as np

from pathlib import Path
from sklearn.ensemble import RandomForestRegressor


MODEL_PATH = (
    Path(__file__).resolve().parent
    / "models"
    / "eta_random_forest.joblib"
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

    def train(self, X, y):
        """
        Train the ETA model using historical trip data.
        X: Input features
        y: Actual travel time in minutes
        """

        if len(X) < 10:
            raise ValueError(
                "At least 10 training records are required."
            )

        self.model.fit(X[FEATURE_COLUMNS], y)
        self.is_trained = True

    def predict(self, distance_km, speed_kmh,
                hour, day_of_week, traffic_factor):

        if not self.is_trained:
            raise RuntimeError(
                "ETA model has not been trained."
            )

        if distance_km < 0 or speed_kmh <= 0:
            raise ValueError(
                "Distance must be non-negative and speed must be positive."
            )

        features = [[
            distance_km,
            speed_kmh,
            hour,
            day_of_week,
            traffic_factor
        ]]

        prediction = self.model.predict(features)[0]

        return round(max(0.0, float(prediction)), 2)

    def save(self):
        if not self.is_trained:
            raise RuntimeError(
                "Cannot save an untrained model."
            )

        MODEL_PATH.parent.mkdir(
            parents=True,
            exist_ok=True
        )

        joblib.dump(self.model, MODEL_PATH)

    def load(self):
        if not MODEL_PATH.exists():
            raise FileNotFoundError(
                "Trained ETA model file not found."
            )

        self.model = joblib.load(MODEL_PATH)
        self.is_trained = True


eta_estimator = ETAEstimator()
