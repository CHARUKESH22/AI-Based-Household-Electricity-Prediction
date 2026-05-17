import sys
import json
import joblib
import pandas as pd
import os

def predict():
    try:
        # Read JSON input from standard input
        input_data = sys.stdin.read()
        data = json.loads(input_data)
        
        # Load the trained model and encoders
        model_dir = os.path.join(os.path.dirname(__file__), 'model')
        model_path = os.path.join(model_dir, 'electricity_model.pkl')
        encoders_path = os.path.join(model_dir, 'encoders.pkl')
        
        if not os.path.exists(model_path) or not os.path.exists(encoders_path):
            print(json.dumps({"error": "Model or encoders not found. Run train_model.py first."}))
            return

        model = joblib.load(model_path)
        encoders = joblib.load(encoders_path)
        
        # Define the exact feature order expected by the model
        features = [
            'Fan', 'Refrigerator', 'AirConditioner', 'Television', 
            'Monitor', 'MotorPump', 'WashingMachine', 'Microwave', 
            'Heater', 'Month', 'City', 'Company'
        ]
        
        # Construct DataFrame from input data, filling missing values with 0
        df = pd.DataFrame([{col: data.get(col, 0) for col in features}])
        
        # Encode categorical inputs
        for col in ['City', 'Company']:
            if col in encoders and col in df.columns:
                try:
                    # In case user inputs a city/company not seen in training
                    val = df[col].iloc[0]
                    if val in encoders[col].classes_:
                        df[col] = encoders[col].transform([val])[0]
                    else:
                        # Default to the most frequent if unseen (or 0)
                        df[col] = 0
                except Exception as e:
                    df[col] = 0

        # Predict
        prediction = model.predict(df)[0]
        
        # Output result as JSON
        print(json.dumps({"predicted_bill": round(prediction, 2)}))
        
    except Exception as e:
        print(json.dumps({"error": str(e)}))

if __name__ == "__main__":
    predict()
