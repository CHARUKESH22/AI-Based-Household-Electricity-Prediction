const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'backend/energy.db');
const db = new sqlite3.Database(dbPath);

console.log('--- DATABASE DIAGNOSTIC ---');

db.serialize(() => {
    db.get('SELECT COUNT(*) as count FROM readings', (err, row) => {
        console.log('Total Readings:', row.count);
    });

    db.all('SELECT date, time, timestamp FROM readings ORDER BY id DESC LIMIT 5', (err, rows) => {
        console.log('Latest 5 records:', JSON.stringify(rows, null, 2));
    });

    const analyticsSql = `
        SELECT 
            strftime('%H:00', timestamp, 'localtime') as hour,
            COUNT(*) as count,
            AVG(global_active_power) as avg_power
        FROM readings 
        GROUP BY hour
    `;
    db.all(analyticsSql, (err, rows) => {
        console.log('Analytics Aggregation (by Hour):', JSON.stringify(rows, null, 2));
        db.close();
    });
});
