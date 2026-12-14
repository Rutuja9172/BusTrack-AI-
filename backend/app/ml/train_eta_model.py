
import pandas as pd

from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, mean_squared_error

from app.ml.eta_model import eta_estimator, FEATURE_COLUMNS


DATASET_PATH = "app/ml/datasets/eta_training_data.csv"


def train_eta_model():

    print("Loading ETA training dataset...")

    df = pd.read_csv(DATASET_PATH)

    required_columns = FEATURE_COLUMNS + [
        "actual_travel_time_minutes"
    ]

    missing = [
        column for column in required_columns
        if column not in df.columns
    ]

    if missing:
        raise ValueError(f"Missing columns: {missing}")

    df = df[required_columns].apply(
        pd.to_numeric, errors="coerce"
    ).dropna()

    if len(df) < 13:
        raise ValueError(
            "At least 13 valid historical journey records "
            "are required. Add verified data before training."
        )

    X = df[FEATURE_COLUMNS]
    y = df["actual_travel_time_minutes"]

    if (X["distance_km"] < 0).any():
        raise ValueError("Distance cannot be negative.")

    if (X["speed_kmh"] <= 0).any():
        raise ValueError("Speed must be greater than zero.")

    if not X["hour"].between(0, 23).all():
        raise ValueError("Hour must be between 0 and 23.")

    if not X["day_of_week"].between(0, 6).all():
        raise ValueError("Day must be between 0 and 6.")

    if (y <= 0).any():
        raise ValueError("Actual travel time must be positive.")

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42
    )

    print("Training Random Forest model...")

    eta_estimator.train(X_train, y_train)

    predictions = eta_estimator.model.predict(X_test)

    mae = mean_absolute_error(y_test, predictions)
    rmse = mean_squared_error(
        y_test, predictions
    ) ** 0.5

    eta_estimator.save()

    print("\nETA MODEL TRAINING COMPLETED")
    print("----------------------------")
    print(f"Training records: {len(X_train)}")
    print(f"Testing records: {len(X_test)}")
    print(f"MAE: {mae:.2f} minutes")
    print(f"RMSE: {rmse:.2f} minutes")
    print("Model saved successfully.")


if __name__ == "__main__":
    train_eta_model()
