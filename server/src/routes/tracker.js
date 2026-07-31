const express = require('express');
const db = require('../db');
const { withTrackerDerived, withContractDerived } = require('../utils/calc');

const router = express.Router();

function logActivity(entityType, entityId, action, summary, userName) {
  db.prepare(
    `INSERT INTO activity_log (entity_type, entity_id, action, summary, user_name) VALUES (?,?,?,?,?)`
  ).run(entityType, entityId, action, summary, userName);
}

// GET /api/tracker - every tracker row joined with its contract + client, only for Signed contracts by default
router.get('/', (req, res) => {
  const { includeAll } = req.query;
  let sql = `
    SELECT t.*, c.client_id, c.sku, c.status, c.start_date, c.end_date,
           c.offshore_hours, c.offshore_rate, c.local_hours, c.local_rate,
           cl.name AS client_name
    FROM tracker t
    JOIN contracts c ON c.id = t.contract_id
    JOIN clients cl ON cl.id = c.client_id
  `;
  if (!includeAll) sql += ` WHERE c.status = 'Signed'`;
  sql += ' ORDER BY t.updated_at DESC';
  const rows = db.prepare(sql).all();
  res.json(rows.map(withTrackerDerived));
});

// PUT /api/tracker/:contractId - update budgeted / actual hours
router.put('/:contractId', (req, res) => {
  const { budgeted_hours, actual_hours } = req.body;
  const existing = db.prepare('SELECT * FROM tracker WHERE contract_id = ?').get(req.params.contractId);
  if (!existing) return res.status(404).json({ error: 'Tracker entry not found for this contract.' });

  const userName = req.user.name;
  const newBudgeted = budgeted_hours !== undefined ? budgeted_hours : existing.budgeted_hours;
  const newActual = actual_hours !== undefined ? actual_hours : existing.actual_hours;

  db.prepare(
    `UPDATE tracker SET budgeted_hours=?, actual_hours=?, updated_at=datetime('now'), updated_by=? WHERE contract_id=?`
  ).run(newBudgeted, newActual, userName, req.params.contractId);

  const contract = db
    .prepare(`SELECT c.*, cl.name AS client_name FROM contracts c JOIN clients cl ON cl.id=c.client_id WHERE c.id=?`)
    .get(req.params.contractId);

  logActivity(
    'tracker',
    req.params.contractId,
    'update',
    `${userName} logged hours for ${contract.client_name} (${contract.sku}): ${newActual} of ${newBudgeted}h used`,
    userName
  );

  const row = db
    .prepare(
      `SELECT t.*, c.sku, c.status, c.start_date, c.end_date, cl.name AS client_name
       FROM tracker t JOIN contracts c ON c.id=t.contract_id JOIN clients cl ON cl.id=c.client_id
       WHERE t.contract_id=?`
    )
    .get(req.params.contractId);
  res.json(withTrackerDerived(row));
});

module.exports = router;
