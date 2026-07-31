require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const contractsRoutes = require('./routes/contracts');
const trackerRoutes = require('./routes/tracker');
const dashboardRoutes = require('./routes/dashboard');
const activityRoutes = require('./routes/activity');
const exportRoutes = require('./routes/export');

const app = express();
app.use(cors());
app.use(express.json());

// Simple user attribution middleware via X-User-Name header (defaults to 'Team Member')
app.use((req, res, next) => {
  const customName = req.headers['x-user-name'] || req.headers['user-name'];
  req.user = { name: customName || 'Team Member' };
  next();
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/contracts', contractsRoutes);
app.use('/api/tracker', trackerRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/export', exportRoutes);

// Serve production client build statically on port 4000
const distPath = path.join(__dirname, '../../client/dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(distPath, 'index.html'));
    }
  });
}

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Support Tracker API & App listening on port ${PORT}`);
});
