const express = require('express');
const db = require('../db');

const router = express.Router();

router.get('/', (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const rows = db.prepare(`SELECT * FROM activity_log ORDER BY created_at DESC LIMIT ?`).all(limit);
  res.json(rows);
});

module.exports = router;
