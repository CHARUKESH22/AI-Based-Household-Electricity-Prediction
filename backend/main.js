const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

// Load Real-Time CSV into memory
let realtimeData = [];

const systemLogs = [];
const addLog = (message, type) => {
    if (systemLogs.length > 0 && systemLogs[0].message === message) return;
    systemLogs.unshift({ message, type, timestamp: Date.now() });
    if (systemLogs.length > 5) systemLogs.pop();
};

let realtimePointer = 0;
let predictionBuffer = [];
let previousBill = 0;

let deviceState = {
    Fan: true, AirConditioner: true, Television: true,
    Refrigerator: true, Heater: true, WashingMachine: true,
    Microwave: true, Monitor: true, MotorPump: true
};

let appSettings = {
    user: { name: 'Captain.V', city: 'Hyderabad' },
    provider: 'Tata Power',
    tariff: { rate: 6, slab_billing: false },
    device_power: {
        Fan: 0.075, AirConditioner: 1.5, Television: 0.1,
        Refrigerator: 0.15, Heater: 2.0, WashingMachine: 0.5,
        Microwave: 1.0, Monitor: 0.05, MotorPump: 1.0
    },
    intervals: { refresh: 60000, prediction: 300000 },
    alerts: { enabled: true, spike: true, high_usage: true },
    mode: 'simulation'
};

let deviceBuffer = [];
let mlPredictedBill = 0;
let bill_history = [];
let unifiedData = {};

let currentDay = null;
let todayReadings = [];
let todayUnits = 0;

let syncTimer = null;
let mlTimer = null;

function processNextRow() {
    if (realtimeData.length === 0) return;

    let row = { ...realtimeData[realtimePointer] };
    realtimePointer = (realtimePointer + 1) % realtimeData.length;

    let ogTotalPower = row.Total_Power_kW || 0;
    let powerReduction = 0;

    const apps = ['Fan', 'AirConditioner', 'Television', 'Refrigerator', 'Heater', 'WashingMachine', 'Microwave', 'Monitor', 'MotorPump'];
    apps.forEach(app => {
        if (!deviceState[app]) {
            powerReduction += (row[`${app}_usage`] || 0);
            row[`${app}_usage`] = 0;
        }
    });

    row.Total_Power_kW = Math.max(0, ogTotalPower - powerReduction);
    row.Units_Consumed = row.Total_Power_kW / 60; 

    let rowDay = row.Date;
    if (rowDay !== currentDay) {
        currentDay = rowDay;
        todayReadings = [];
        todayUnits = 0;
    }

    todayReadings.push({
        ActualTime: row.Time,
        total_power: row.Total_Power_kW
    });

    todayUnits += row.Units_Consumed;

    deviceBuffer.push(row);
    if (deviceBuffer.length > 60) deviceBuffer.shift();

    predictionBuffer.push(row);
    if (predictionBuffer.length > 1440) predictionBuffer.shift();

    // Compute unified data
    let avgUsage = { Fan: 0, AC: 0, TV: 0, Refrigerator: 0, Heater: 0, WashingMachine: 0, Microwave: 0, Monitor: 0, MotorPump: 0 };
    let totalPower = 0;
    let unitsConsumed = 0;
    
    deviceBuffer.forEach(r => {
        avgUsage.Fan += r.Fan_usage || 0;
        avgUsage.AC += r.AirConditioner_usage || 0;
        avgUsage.TV += r.Television_usage || 0;
        avgUsage.Refrigerator += r.Refrigerator_usage || 0;
        avgUsage.Heater += r.Heater_usage || 0;
        avgUsage.WashingMachine += r.WashingMachine_usage || 0;
        avgUsage.Microwave += r.Microwave_usage || 0;
        avgUsage.Monitor += r.Monitor_usage || 0;
        avgUsage.MotorPump += r.MotorPump_usage || 0;
        totalPower += r.Total_Power_kW || 0;
        unitsConsumed += r.Units_Consumed || 0;
    });

    const len = deviceBuffer.length || 1;
    for (const key in avgUsage) avgUsage[key] /= len;
    totalPower /= len;

    let percentages = {};
    let breakdown = {};
    for (const key in avgUsage) {
        percentages[key] = totalPower > 0 ? (avgUsage[key] / totalPower) * 100 : 0;
        breakdown[key] = totalPower > 0 ? (avgUsage[key] / totalPower) * mlPredictedBill : 0;
    }

    let peakRow = predictionBuffer[0] || row;
    predictionBuffer.forEach(r => {
        if (r.Total_Power_kW > peakRow.Total_Power_kW) peakRow = r;
    });

    const peakApps = [
        { name: 'AC', val: peakRow.AirConditioner_usage || 0 },
        { name: 'Fridge', val: peakRow.Refrigerator_usage || 0 },
        { name: 'Heater', val: peakRow.Heater_usage || 0 },
        { name: 'Fan', val: peakRow.Fan_usage || 0 },
        { name: 'TV', val: peakRow.Television_usage || 0 }
    ].sort((a, b) => b.val - a.val).filter(a => a.val > 0.1).slice(0, 2).map(a => a.name).join(', ');

    let min = mlPredictedBill, max = mlPredictedBill;
    if (bill_history.length > 0) {
        min = Math.min(...bill_history);
        max = Math.max(...bill_history);
    }

    let insights = [];

    if (bill_history.length > 5) {
        let last5 = bill_history.slice(-5);
        let previous_avg = last5.reduce((a, b) => a + b, 0) / last5.length;
        if (mlPredictedBill > previous_avg * 1.1) insights.push("Increasing bill trend detected.");
        else if (mlPredictedBill < previous_avg) insights.push("Decreasing bill trend.");
    }

    const last10 = deviceBuffer.slice(-10);
    const avg_last_10 = last10.reduce((sum, r) => sum + (r.Total_Power_kW || 0), 0) / (last10.length || 1);
    if (appSettings.alerts.enabled && appSettings.alerts.spike && last10.length >= 10 && row.Total_Power_kW > avg_last_10 * 1.5) {
        addLog("High usage power spike detected!", "danger");
    }

    let topDevice = Object.keys(percentages).reduce((a, b) => percentages[a] > percentages[b] ? a : b);
    if (appSettings.alerts.enabled && appSettings.alerts.high_usage && percentages[topDevice] > 45 && totalPower > 0.5) {
        addLog(`${topDevice} is dominating power grid (${percentages[topDevice].toFixed(0)}%)`, "warning");
    }

    let previous_bill = bill_history.length > 1 ? bill_history[bill_history.length - 2] : mlPredictedBill;
    let change_percent = previous_bill > 0 ? ((mlPredictedBill - previous_bill) / previous_bill) * 100 : 0;
    
    if (appSettings.alerts.enabled && change_percent > 5) {
        addLog("Alert: Rapid estimated bill increase", "danger");
    }

    let sortedApps = Object.entries(avgUsage).sort((a, b) => b[1] - a[1]);
    let top_appliances = {};
    let others = 0;
    for (let i = 0; i < sortedApps.length; i++) {
        if (i < 4) {
            top_appliances[sortedApps[i][0]] = sortedApps[i][1];
        } else {
            others += sortedApps[i][1];
        }
    }
    if (others > 0) top_appliances['Others'] = others;

    unifiedData = {
        timestamp: Date.now(),
        ...row,
        AC_usage: avgUsage.AC,
        predicted_bill: mlPredictedBill,
        previous_bill,
        change_percent,
        confidence_range: { min, max },
        total_power: totalPower,
        units_consumed: todayUnits,
        today_cost: todayUnits * appSettings.tariff.rate,
        daily_units: todayUnits,
        today_readings: todayReadings,
        appliance_usage: avgUsage,
        appliances: avgUsage,
        top_appliances,
        percentages,
        breakdown,
        forecast: {
            normal: mlPredictedBill,
            reduced_10_percent: mlPredictedBill * 0.9,
            increased_10_percent: mlPredictedBill * 1.1
        },
        bill_history: bill_history.map((val, idx) => ({ name: `T-${bill_history.length - idx}`, value: val })),
        peak_load: (peakRow.Total_Power_kW || 0).toFixed(2),
        peak_appliances: peakApps || 'None',
        alerts: systemLogs,
        insights,
        state: deviceState,
        reading: row.Total_Power_kW || 0
    };
}

function runMLPrediction() {
    if (deviceBuffer.length === 0) return;
    
    let avgUsage = {
        Fan: 0, Refrigerator: 0, AirConditioner: 0, Television: 0,
        Monitor: 0, MotorPump: 0, WashingMachine: 0, Microwave: 0, Heater: 0
    };
    deviceBuffer.forEach(r => {
        for(let k in avgUsage) avgUsage[k] += r[`${k}_usage`] || 0;
    });
    for(let k in avgUsage) avgUsage[k] /= deviceBuffer.length;

    const payload = { ...avgUsage, Month: 3, City: appSettings.user.city, Company: appSettings.provider };
    
    const pythonProcess = spawn('C:\\Users\\capta\\AppData\\Local\\Programs\\Python\\Python311\\python.exe', [path.join(__dirname, 'predict_manual.py')]);
    pythonProcess.stdin.write(JSON.stringify(payload));
    pythonProcess.stdin.end();

    let output = '';
    pythonProcess.stdout.on('data', d => output += d.toString());
    pythonProcess.on('close', code => {
        if (code === 0) {
            try {
                const res = JSON.parse(output);
                if (res.predicted_bill) {
                    if (mlPredictedBill === 0) mlPredictedBill = res.predicted_bill;
                    else mlPredictedBill = 0.8 * mlPredictedBill + 0.2 * res.predicted_bill;

                    bill_history.push(mlPredictedBill);
                    if (bill_history.length > 50) bill_history.shift();
                }
            } catch (e) {}
        }
    });
}

function startLoops() {
    if (syncTimer) clearInterval(syncTimer);
    if (mlTimer) clearInterval(mlTimer);
    
    // Process first row immediately
    processNextRow();
    runMLPrediction();
    
    syncTimer = setInterval(processNextRow, appSettings.intervals.refresh);
    mlTimer = setInterval(runMLPrediction, appSettings.intervals.prediction);
    console.log(`System loops started. Sync: ${appSettings.intervals.refresh}ms, ML: ${appSettings.intervals.prediction}ms`);
}

// startLoops() call moved after loadCSV()


function loadCSV() {
    const csvPath = path.resolve(__dirname, '..', 'realtime_simulator_10000.csv');
    try {
        const fileContent = fs.readFileSync(csvPath, 'utf8');
        const lines = fileContent.trim().split('\n');
        const headers = lines[0].split(',').map(h => h.trim());

        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',');
            if (values.length === headers.length) {
                let row = {};
                for (let j = 0; j < headers.length; j++) {
                    let val = values[j].trim();
                    if (!isNaN(val) && val !== '') {
                        row[headers[j]] = parseFloat(val);
                    } else {
                        row[headers[j]] = val;
                    }
                }
                realtimeData.push(row);
            }
        }
        console.log(`Loaded ${realtimeData.length} realtime records from CSV.`);
    } catch (err) {
        console.error('Failed to load realtime CSV:', err.message);
    }
}

function syncToRealClock() {
    if (realtimeData.length === 0) return;
    
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    
    // Attempt to find a matching time in the first 24h of dataset
    // or just use the currentMinutes index if the dataset is 1m resolution
    realtimePointer = currentMinutes % realtimeData.length;
    
    // Clear and pre-populate todayReadings from midnight up to NOW
    todayReadings = [];
    todayUnits = 0;
    
    for (let i = 0; i <= realtimePointer; i++) {
        let row = { ...realtimeData[i] };
        todayReadings.push({
            ActualTime: row.Time,
            total_power: row.Total_Power_kW
        });
        todayUnits += row.Units_Consumed;
    }
    
    console.log(`Synced simulation to real-time clock: ${now.toLocaleTimeString()} (Offset: ${realtimePointer}m)`);
}

loadCSV();
syncToRealClock();
startLoops();
const app = express();
const port = 8000;

app.use(cors());
app.use(express.json());

// Initialize SQLite Database
const dbPath = path.resolve(__dirname, 'energy.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');

        // Create tables
        db.serialize(() => {
            db.run(`CREATE TABLE IF NOT EXISTS readings (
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
            )`);

            db.run(`CREATE TABLE IF NOT EXISTS alerts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                message TEXT,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            )`);

            db.run(`CREATE TABLE IF NOT EXISTS appliance_states (
                appliance_name TEXT PRIMARY KEY,
                is_on BOOLEAN
            )`, () => {
                // Initialize default appliances if they don't exist
                const appliances = ['Fridge', 'AC', 'Heater'];
                const stmt = db.prepare("INSERT OR IGNORE INTO appliance_states (appliance_name, is_on) VALUES (?, ?)");
                for (const app of appliances) {
                    stmt.run([app, true]);
                }
                stmt.finalize();
            });
        });
    }
});

// API Endpoints
app.get('/api/realtime', (req, res) => {
    if (!unifiedData.total_power) return res.status(500).json({ error: "Realtime data not loaded" });
    res.json(unifiedData);
});

app.get('/api/settings', (req, res) => {
    res.json(appSettings);
});

app.post('/api/settings', (req, res) => {
    appSettings = req.body;
    startLoops();
    res.json({ status: "success" });
});

app.post('/api/system/reset', (req, res) => {
    deviceBuffer = [];
    predictionBuffer = [];
    bill_history = [];
    todayReadings = [];
    todayUnits = 0;
    realtimePointer = 0;
    systemLogs = [];
    mlPredictedBill = 0;
    addLog("System has been manually reset", "info");
    res.json({ status: "success" });
});

app.get('/api/devices/realtime', (req, res) => {
    if (!unifiedData.total_power) return res.status(500).json({ error: "Realtime data not loaded" });
    res.json(unifiedData);
});

app.post('/api/devices/toggle', (req, res) => {
    const { device, state } = req.body;
    let mappedDevice = device;
    if(device === 'AC') mappedDevice = 'AirConditioner';
    if(device === 'TV') mappedDevice = 'Television';
    
    if (deviceState[mappedDevice] !== undefined) {
        deviceState[mappedDevice] = state;
        addLog(`${device} was switched ${state ? 'ON' : 'OFF'} by user`, "info");
        res.json({ status: "success", device: mappedDevice, state });
    } else {
        res.status(400).json({ error: "Unknown device" });
    }
});

app.get('/api/analytics', (req, res) => {
    if (!unifiedData.total_power) return res.status(500).json({ error: "Realtime data not loaded" });
    res.json(unifiedData);
});

app.get('/api/analytics/hourly', (req, res) => {
    const sql = `
        SELECT 
            strftime('%H:00', timestamp, 'localtime') as hour,
            AVG(global_active_power) as avg_power,
            SUM(global_active_power) / 60 as energy_kWh
        FROM readings 
        WHERE timestamp >= datetime('now', '-24 hours')
        GROUP BY hour
        ORDER BY hour ASC
    `;
    db.all(sql, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

app.get('/api/analytics/efficiency', (req, res) => {
    const sql = `
        SELECT 
            'Kitchen' as name, AVG(sub_metering_1) as value, '#3b82f6' as color UNION ALL
        SELECT 
            'Laundry' as name, AVG(sub_metering_2) as value, '#a855f7' as color UNION ALL
        SELECT 
            'Climate' as name, AVG(sub_metering_3) as value, '#10b981' as color
        FROM readings
    `;
    db.all(sql, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// Manual Prediction Endpoint
app.post('/api/predict_manual', (req, res) => {
    // Expected to receive JSON with appliance usage, month, city, provider
    const body = req.body;
    
    // Map the new input format to the internal python model format
    const mappedData = {
        Fan: body.Fan || 0,
        Refrigerator: body.Refrigerator || 0,
        AirConditioner: body.AC || 0,
        Television: body.TV || 0,
        Monitor: body.Monitor || 0,
        MotorPump: body.MotorPump || 0,
        WashingMachine: body.WashingMachine || 0,
        Microwave: body.Microwave || 0,
        Heater: body.Heater || 0,
        Month: body.month || 1,
        City: body.city || 'Chennai',
        Company: body.provider || 'TNPDCL'
    };

    const inputData = JSON.stringify(mappedData);

    const pythonProcess = spawn('C:\\Users\\capta\\AppData\\Local\\Programs\\Python\\Python311\\python.exe', [path.join(__dirname, 'predict_manual.py')]);

    let output = '';
    let errorOutput = '';

    pythonProcess.stdout.on('data', (data) => {
        output += data.toString();
    });

    pythonProcess.stderr.on('data', (data) => {
        errorOutput += data.toString();
    });

    pythonProcess.on('close', (code) => {
        if (code !== 0) {
            console.error(`Python script exited with code ${code}: ${errorOutput}`);
            return res.status(500).json({ error: 'Failed to run prediction script' });
        }

        try {
            const result = JSON.parse(output);
            if (result.error) {
                return res.status(400).json(result);
            }
            res.json(result);
        } catch (e) {
            console.error("Failed to parse python output:", output);
            res.status(500).json({ error: 'Failed to parse model prediction' });
        }
    });

    // Write input data to the python process standard input
    pythonProcess.stdin.write(inputData);
    pythonProcess.stdin.end();
});

app.listen(port, () => {
    console.log(`Node backend running on http://localhost:${port}`);
});
app.post('/api/readings', (req, res) => {
    const {
        date,
        time,
        global_active_power,
        global_reactive_power,
        voltage,
        global_intensity,
        sub_metering_1,
        sub_metering_2,
        sub_metering_3
    } = req.body;

    const sql = `
        INSERT INTO readings (
            date, time, global_active_power, global_reactive_power,
            voltage, global_intensity, sub_metering_1,
            sub_metering_2, sub_metering_3
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.run(sql, [
        date, time, global_active_power, global_reactive_power,
        voltage, global_intensity, sub_metering_1,
        sub_metering_2, sub_metering_3
    ], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ status: "success" });
    });
});