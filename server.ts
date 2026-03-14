import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database('vos_audit.db');

// Initialize DB
db.exec(`
  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    event_type TEXT,
    camera_id TEXT,
    vin TEXT,
    result TEXT,
    details TEXT
  );
  
  CREATE TABLE IF NOT EXISTS rois (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    camera_id TEXT,
    name TEXT,
    x REAL,
    y REAL,
    width REAL,
    height REAL,
    params TEXT
  );
`);

async function startServer() {
  const app = express();
  const server = createServer(app);
  const wss = new WebSocketServer({ server });

  app.use(express.json());

  // Cognitive Core: Intent Parser (Simulated)
  app.post('/api/cognitive/parse', (req, res) => {
    const { prompt } = req.body;
    console.log('Parsing intent:', prompt);
    
    // Simple rule-based parser for the demo
    let intent = { action: 'unknown', target: 'none', params: {} };
    
    if (prompt.toLowerCase().includes('arañazo') || prompt.toLowerCase().includes('scratch')) {
      intent = { action: 'detect_anomaly', target: 'surface', params: { type: 'scratch' } };
    } else if (prompt.toLowerCase().includes('vin') || prompt.toLowerCase().includes('etiqueta')) {
      intent = { action: 'ocr', target: 'label', params: { type: 'vin' } };
    } else if (prompt.toLowerCase().includes('color')) {
      intent = { action: 'chromatic_isolation', target: 'body', params: { mode: 'hsv_mask' } };
    }
    
    res.json({ intent });
  });

  // Audit Logs API
  app.get('/api/audit', (req, res) => {
    const logs = db.prepare('SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 100').all();
    res.json(logs);
  });

  // ROI Management
  app.get('/api/rois/:cameraId', (req, res) => {
    const rois = db.prepare('SELECT * FROM rois WHERE camera_id = ?').all(req.params.cameraId);
    res.json(rois);
  });

  app.post('/api/rois', (req, res) => {
    const { camera_id, name, x, y, width, height, params } = req.body;
    const info = db.prepare('INSERT INTO rois (camera_id, name, x, y, width, height, params) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(camera_id, name, x, y, width, height, JSON.stringify(params));
    res.json({ id: info.lastInsertRowid });
  });

  // Wireless Trigger Simulation
  app.post('/api/trigger', (req, res) => {
    const { source, type, vin } = req.body;
    console.log(`Wireless Trigger Received: Source=${source}, Type=${type}, VIN=${vin}`);
    
    // Broadcast trigger to all connected camera clients (simulated)
    const triggerEvent = JSON.stringify({
      type: 'TRIGGER_EVENT',
      payload: { source, type, vin, timestamp: new Date().toISOString() }
    });
    
    wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(triggerEvent);
      }
    });

    // Log the event
    db.prepare('INSERT INTO audit_logs (event_type, camera_id, vin, result, details) VALUES (?, ?, ?, ?, ?)')
      .run('WIRELESS_TRIGGER', 'GATEWAY', vin || 'N/A', 'OK', `Trigger from ${source}`);

    res.json({ status: 'Trigger broadcasted' });
  });

  // WebSocket Logic
  wss.on('connection', (ws) => {
    console.log('Client connected to V-OS Swarm');
    
    ws.on('message', (message) => {
      const data = JSON.parse(message.toString());
      
      if (data.type === 'INSPECTION_RESULT') {
        const { camera_id, vin, result, details } = data.payload;
        db.prepare('INSERT INTO audit_logs (event_type, camera_id, vin, result, details) VALUES (?, ?, ?, ?, ?)')
          .run('INSPECTION', camera_id, vin, result, JSON.stringify(details));
        
        // Broadcast result to UI clients
        wss.clients.forEach(client => {
          if (client !== ws && client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(data));
          }
        });
      }
    });
  });

  // Vite Integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  const PORT = 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`V-OS Cognitive Elastic running on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start V-OS Server:', err);
});
