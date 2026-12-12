const openDb = require('./db');
const { createApp } = require('./app');

const port = process.env.PORT || 3000;
const file = openDb.resolveFile();
console.log('Database file:', file);
if (process.env.RESEND_API_KEY && !process.env.BASE_URL) { console.error('BASE_URL (e.g. https://your-app.onrender.com) is required when email is enabled.'); process.exit(1); }
const db = openDb(file);
const maintenance = () => { try { openDb.prune(db); openDb.backup(db, file); } catch (e) { console.error(JSON.stringify({ level: 'error', app: 'darb', task: 'maintenance', message: e.message })); } };
maintenance();
setInterval(maintenance, 24 * 3600e3).unref();
createApp(db, { backup: () => openDb.backup(db, file) }).listen(port, () => console.log(`Darb | درب running on http://localhost:${port}`));
