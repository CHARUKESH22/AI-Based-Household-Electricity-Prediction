from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import sqlite3
import datetime

app = FastAPI()

# Allow frontend requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Database
def init_db():
    conn = sqlite3.connect("energy.db")
    cursor = conn.cursor()
    cursor.execute('''CREATE TABLE IF NOT EXISTS readings (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        date TEXT,
                        time TEXT,
                        global_active_power REAL,
                        global_reactive_power REAL,
                        voltage REAL,
                        global_intensity REAL,
                        sub_metering_1 REAL,
                        sub_metering_2 REAL,
                        sub_metering_3 REAL,
                        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
                    )''')
    cursor.execute('''CREATE TABLE IF NOT EXISTS alerts (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        message TEXT,
                        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
                    )''')
    cursor.execute('''CREATE TABLE IF NOT EXISTS appliance_states (
                        appliance_name TEXT PRIMARY KEY,
                        is_on BOOLEAN
                    )''')
    
    # Initialize default appliance states
    for appliance in ["Fridge", "AC", "Heater"]:
        cursor.execute("INSERT OR IGNORE INTO appliance_states (appliance_name, is_on) VALUES (?, ?)", (appliance, True))

    conn.commit()
    conn.close()

init_db()

class ReadingPayload(BaseModel):
    date: str
    time: str
    global_active_power: float
    global_reactive_power: float
    voltage: float
    global_intensity: float
    sub_metering_1: float
    sub_metering_2: float
    sub_metering_3: float

@app.post("/api/readings")
def receive_reading(payload: ReadingPayload):
    conn = sqlite3.connect("energy.db")
    cursor = conn.cursor()
    cursor.execute('''INSERT INTO readings (
                        date, time, global_active_power, global_reactive_power, voltage, global_intensity, sub_metering_1, sub_metering_2, sub_metering_3
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)''',
                   (payload.date, payload.time, payload.global_active_power, payload.global_reactive_power, payload.voltage, payload.global_intensity, payload.sub_metering_1, payload.sub_metering_2, payload.sub_metering_3))
    
    # Simple alert logic
    if payload.global_active_power > 5.0: # arbitrary threshold
       cursor.execute('''INSERT INTO alerts (message) VALUES (?)''', (f"High usage detected! Power: {payload.global_active_power} kW",))

    conn.commit()
    conn.close()
    return {"status": "success"}

@app.get("/api/readings/live")
def get_live_readings():
    conn = sqlite3.connect("energy.db")
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute('''SELECT * FROM readings ORDER BY id DESC LIMIT 50''') # Last 50 readings
    rows = cursor.fetchall()
    
    cursor.execute('''SELECT * FROM alerts ORDER BY id DESC LIMIT 10''')
    alerts = cursor.fetchall()
    
    conn.close()
    return {
        "readings": [dict(row) for row in rows][::-1], # Reverse so oldest is first for chart
        "alerts": [dict(row) for row in alerts]
    }

class ApplianceControl(BaseModel):
    appliance_name: str
    is_on: bool

@app.post("/api/control/appliance")
def control_appliance(payload: ApplianceControl):
    conn = sqlite3.connect("energy.db")
    cursor = conn.cursor()
    cursor.execute('''UPDATE appliance_states SET is_on = ? WHERE appliance_name = ?''', (payload.is_on, payload.appliance_name))
    conn.commit()
    conn.close()
    return {"status": "success", "appliance": payload.appliance_name, "state": payload.is_on}

@app.get("/api/control/appliances")
def get_appliances():
    conn = sqlite3.connect("energy.db")
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute('''SELECT * FROM appliance_states''')
    rows = cursor.fetchall()
    conn.close()
    return {"appliances": [dict(row) for row in rows]}
