
from app.models import (
    User,
    Operator,
    Bus,
    Driver,
    Route,
    BusStop,
    RouteStop,
    Trip,
    BusLocation,
    ETAPrediction,
    Notification,
    FavouriteRoute,
)

models = [
    ("User", User),
    ("Operator", Operator),
    ("Bus", Bus),
    ("Driver", Driver),
    ("Route", Route),
    ("BusStop", BusStop),
    ("RouteStop", RouteStop),
    ("Trip", Trip),
    ("BusLocation", BusLocation),
    ("ETAPrediction", ETAPrediction),
    ("Notification", Notification),
    ("FavouriteRoute", FavouriteRoute),
]

print("\nBUS TRACK AI - MODEL VERIFICATION\n")

for name, model in models:
    print(f"SUCCESS: {name} -> {model.__tablename__}")

print(f"\nTotal models loaded: {len(models)}")
