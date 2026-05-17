import time
import requests
import argparse
import sys

# URL for the backend API
API_URL = "http://localhost:8000/api/readings"

def main():
    parser = argparse.ArgumentParser(description="Simulate IoT data stream.")
    parser.add_argument("--data", type=str, default="../household_power_consumption_one_day.txt", help="Path to data file")
    parser.add_argument("--delay", type=float, default=1.0, help="Delay between readings in seconds")
    args = parser.parse_args()

    try:
        with open(args.data, "r") as f:
            headers = f.readline().strip().split(";")
            print(f"Headers: {headers}")
            
            for line in f:
                parts = line.strip().split(";")
                if len(parts) < 9 or "?" in parts:
                    continue  # Skip invalid or missing data
                
                payload = {
                    "date": parts[0],
                    "time": parts[1],
                    "global_active_power": float(parts[2]),
                    "global_reactive_power": float(parts[3]),
                    "voltage": float(parts[4]),
                    "global_intensity": float(parts[5]),
                    "sub_metering_1": float(parts[6]),
                    "sub_metering_2": float(parts[7]),
                    "sub_metering_3": float(parts[8]),
                }

                try:
                    response = requests.post(API_URL, json=payload)
                    print(f"Sent: {payload['time']} -> Status: {response.status_code}")
                except Exception as e:
                    print(f"Failed to send data: {e}")
                
                time.sleep(args.delay)
    except FileNotFoundError:
        print(f"Error: Could not find dataset at {args.data}", file=sys.stderr)

if __name__ == "__main__":
    main()
