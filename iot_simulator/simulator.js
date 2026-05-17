const fs = require('fs');
const readline = require('readline');
const axios = require('axios');
const path = require('path');

const API_URL = 'http://localhost:8000/api/readings';
const DATA_FILE = path.resolve(__dirname, '../household_power_consumption_one_day.txt');
const DELAY = 1000; // 1 second delay

async function simulate() {
    if (!fs.existsSync(DATA_FILE)) {
        console.error(`Error: Data file not found at ${DATA_FILE}`);
        process.exit(1);
    }

    const fileContent = fs.readFileSync(DATA_FILE, 'utf8');
    const lines = fileContent.split('\n').filter(line => line.trim() !== '');

    if (lines.length < 2) {
        console.error('Error: Dataset is empty or invalid.');
        process.exit(1);
    }

    const headers = lines[0].trim().split(';');
    console.log(`Headers: ${headers.join(', ')}`);

    // Clear old readings on simulator restart for a clean graph
    try {
        // Removed delete endpoint as it doesn't exist - the readings will accumulate naturally
        console.log('[SIM] Starting simulator...');
    } catch (err) {
        console.warn('[SIM] Cleanup non-critical warning:', err.message);
    }

    const getRandomJitter = (val) => val + (Math.random() - 0.5) * 0.05;

    while (true) {
        const now = new Date();
        const currentHHMM = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
        const currentTimeString = now.toLocaleTimeString('en-GB', { hour12: false });

        // Find a record matching current clock minute for realistic baseline behavior
        let record = null;
        for (let i = 1; i < lines.length; i++) {
            const parts = lines[i].trim().split(';');
            if (parts.length > 1 && parts[1].startsWith(currentHHMM)) {
                record = parts;
                break;
            }
        }

        // Fallback to random record if current time not in sample
        if (!record) {
            record = lines[1 + Math.floor(Math.random() * (lines.length - 1))].trim().split(';');
        }

        if (record && record.length >= 9) {
            const payload = {
                date: record[0],
                time: currentTimeString, // Use actual local system clock time (HH:mm:ss)
                global_active_power: getRandomJitter(parseFloat(record[2])),
                global_reactive_power: getRandomJitter(parseFloat(record[3])),
                voltage: getRandomJitter(parseFloat(record[4])),
                global_intensity: getRandomJitter(parseFloat(record[5])),
                sub_metering_1: parseFloat(record[6]),
                sub_metering_2: parseFloat(record[7]),
                sub_metering_3: parseFloat(record[8]),
            };

            try {
                const response = await axios.post(API_URL, payload);
                console.log(`[SIM] Sent: ${payload.time} -> Status: ${response.status} (Base: ${record[1]})`);
            } catch (error) {
                console.error(`[SIM] Failed to send data at ${payload.time}: ${error.message}`);
            }
        }

        await new Promise(resolve => setTimeout(resolve, DELAY));
    }
}

simulate();
