import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import LabelEncoder
import joblib
import os

def train_model():
    dataset_path = os.path.join(os.path.dirname(__file__), '..', 'dataset', 'electricity_dataset_realistic_50000.csv')
    model_dir = os.path.join(os.path.dirname(__file__), 'model')
    model_path = os.path.join(model_dir, 'electricity_model.pkl')
    encoders_path = os.path.join(model_dir, 'encoders.pkl')
    
    # Create model directory if it doesn't exist
    if not os.path.exists(model_dir):
        os.makedirs(model_dir)

    print(f"Loading dataset from {dataset_path}...")
    try:
        df = pd.read_csv(dataset_path)
    except FileNotFoundError:
        print(f"Error: Dataset not found at {dataset_path}")
        return

    # Handle missing/optional columns as instructed
    features = [
        'Fan', 'Refrigerator', 'AirConditioner', 'Television', 
        'Monitor', 'MotorPump', 'WashingMachine', 'Microwave', 
        'Heater', 'Month', 'City', 'Company'
    ]
    target = 'ElectricityBill'

    # Fill NaNs with 0 for optional appliances just in case
    for col in features:
        if col in df.columns and pd.api.types.is_numeric_dtype(df[col]):
            df[col] = df[col].fillna(0)

    # Encode categorical variables
    encoders = {}
    categorical_cols = ['City', 'Company']
    
    for col in categorical_cols:
        if col in df.columns:
            encoder = LabelEncoder()
            df[col] = encoder.fit_transform(df[col])
            encoders[col] = encoder
            
    # Save encoders for prediction step
    joblib.dump(encoders, encoders_path)
    print(f"Saved encoders to {encoders_path}")

    # Ensure all required columns exist
    X = df[features]
    y = df[target]

    print("Splitting data into train/test sets...")
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    print("Training RandomForestRegressor model...")
    model = RandomForestRegressor(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)

    score = model.score(X_test, y_test)
    print(f"Model trained successfully. Test R^2 score: {score:.4f}")

    joblib.dump(model, model_path)
    print(f"Model saved to {model_path}")

if __name__ == "__main__":
    train_model()
