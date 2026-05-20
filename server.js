require('dotenv').config();
const express = require('express');
const cron = require('node-cron');
const path = require('path');
const { runScan } = require('./scanner');
const { sendDigest } = require('./emailer');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let lastScanResult = null;
let isScanning = false;

// --- API routes ---

// Trigger a manual scan
app.post('/api/scan', async (req, res) => {
  if (isScanning) {
    return res.status(429).json({ error: 'Scan already in progress' });
  }
  isScanning = true;
  try {
    console.log('[scan] Starting scan...');
    const result = await runScan();
    lastScanResult = result;
    console.log(`[scan] Done — ${result.items.length} items`);
    res.json(result);
  } catch (err) {
    console.error('[scan] Error:', err.message);
    res.status(500).json({ error: err.message });
  } finally {
    isScanning = false;
  }
});

// Get the last scan result (no API cost)
app.get('/api/last', (req, res) => {
  if (!lastScanResult) {
    return res.status(404).json({ error: 'No scan yet' });
  }
  res.json(lastScanResult);
});

// Save email for digest
app.post('/api/email', (req, res) => {
  const { email } = req.body;
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Invalid email' });
  }
  // In production you'd persist this; for now we confirm receipt
  console.log(`[email] Digest email registered: ${email}`);
  res.json({ ok: true, message: `Digest will be sent to ${email}` });
});

// Health check for Railway
app.get('/health', (req, res) => res.json({ status: 'ok', lastScan: lastScanResult?.scannedAt || null }));

// Serve dashboard for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// --- Daily cron ---
const digestHour = process.env.DIGEST_HOUR || '8';
cron.schedule(`0 ${digestHour} * * *`, async () => {
  console.log('[cron] Running scheduled daily scan...');
  try {
    const result = await runScan();
    lastScanResult = result;
    await sendDigest(result);
  } catch (err) {
    console.error('[cron] Error:', err.message);
  }
}, { timezone: 'America/New_York' });

console.log(`[cron] Daily digest scheduled at ${digestHour}:00 AM ET`);

app.listen(PORT, () => {
  console.log(`\n✅ NY Medicaid Monitor running on port ${PORT}`);
  console.log(`   Dashboard: http://localhost:${PORT}`);
  console.log(`   API scan:  POST http://localhost:${PORT}/api/scan\n`);
});
