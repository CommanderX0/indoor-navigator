const openDb = require('./db');
const { createApp } = require('./app');

const port = process.env.PORT || 3000;
const file = openDb.resolveFile();
console.log('Database file:', file);
if (process.env.RESEND_API_KEY && !process.env.BASE_URL) { console.error('BASE_URL (e.g. https://your-app.onrender.com) is required when email is enabled.'); process.exit(1); }
const db = openDb(file);
const snapshot = () => { try { openDb.backup(db, file); } catch (e) { console.error('backup failed:', e.message); } };
snapshot();
setInterval(snapshot, 24 * 3600e3).unref();
process.on('unhandledRejection', (e) => console.error('unhandled rejection:', e));
createApp(db).listen(port, () => console.log(`Indoor Navigator running on http://localhost:${port}`));
