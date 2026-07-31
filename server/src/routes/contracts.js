const express = require('express');
const db = require('../db');
const { withContractDerived, round2 } = require('../utils/calc');

const router = express.Router();

function logActivity(entityType, entityId, action, summary, userName) {
  db.prepare(
    `INSERT INTO activity_log (entity_type, entity_id, action, summary, user_name) VALUES (?,?,?,?,?)`
  ).run(entityType, entityId, action, summary, userName);
}

function findOrCreateClient(name) {
  const existing = db.prepare('SELECT * FROM clients WHERE name = ?').get(name.trim());
  if (existing) return existing;
  const result = db.prepare('INSERT INTO clients (name) VALUES (?)').run(name.trim());
  return db.prepare('SELECT * FROM clients WHERE id = ?').get(result.lastInsertRowid);
}

function ensureTrackerRow(contractId, budgetedHours, userName) {
  const existing = db.prepare('SELECT * FROM tracker WHERE contract_id = ?').get(contractId);
  if (!existing) {
    db.prepare(
      `INSERT INTO tracker (contract_id, budgeted_hours, actual_hours, updated_by) VALUES (?,?,0,?)`
    ).run(contractId, budgetedHours, userName);
  }
}

// GET /api/contracts?status=&sku=&search=
router.get('/', (req, res) => {
  const { status, sku, search } = req.query;
  let sql = `
    SELECT c.*, cl.name AS client_name
    FROM contracts c
    JOIN clients cl ON cl.id = c.client_id
    WHERE 1=1
  `;
  const params = [];
  if (status) {
    sql += ' AND c.status = ?';
    params.push(status);
  }
  if (sku) {
    sql += ' AND c.sku = ?';
    params.push(sku);
  }
  if (search) {
    sql += ' AND cl.name LIKE ?';
    params.push(`%${search}%`);
  }
  sql += ' ORDER BY c.updated_at DESC';
  const rows = db.prepare(sql).all(...params);
  res.json(rows.map(withContractDerived));
});

router.get('/:id', (req, res) => {
  const row = db
    .prepare(
      `SELECT c.*, cl.name AS client_name FROM contracts c JOIN clients cl ON cl.id = c.client_id WHERE c.id = ?`
    )
    .get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Contract not found.' });
  res.json(withContractDerived(row));
});

router.post('/', (req, res) => {
  const {
    client_name,
    sku = 'BC',
    status = 'Prospect',
    offshore_hours = 0,
    offshore_rate = 0,
    local_hours = 0,
    local_rate = 0,
    start_date = null,
    end_date = null,
    invoiced_status = 'Not Invoiced',
    notes = '',
  } = req.body;

  if (!client_name || !client_name.trim()) {
    return res.status(400).json({ error: 'Client name is required.' });
  }

  const client = findOrCreateClient(client_name);
  const userName = req.user.name;

  const result = db
    .prepare(
      `INSERT INTO contracts
        (client_id, sku, status, offshore_hours, offshore_rate, local_hours, local_rate, start_date, end_date, invoiced_status, notes, updated_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
    )
    .run(
      client.id,
      sku,
      status,
      offshore_hours,
      offshore_rate,
      local_hours,
      local_rate,
      start_date,
      end_date,
      invoiced_status,
      notes,
      userName
    );

  const totalHours = round2(Number(offshore_hours) + Number(local_hours));
  ensureTrackerRow(result.lastInsertRowid, totalHours, userName);

  logActivity('contract', result.lastInsertRowid, 'create', `${userName} added ${client.name} (${sku})`, userName);

  const row = db
    .prepare(
      `SELECT c.*, cl.name AS client_name FROM contracts c JOIN clients cl ON cl.id = c.client_id WHERE c.id = ?`
    )
    .get(result.lastInsertRowid);
  res.status(201).json(withContractDerived(row));
});

router.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM contracts WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Contract not found.' });

  const userName = req.user.name;
  const fields = [
    'sku',
    'status',
    'offshore_hours',
    'offshore_rate',
    'local_hours',
    'local_rate',
    'start_date',
    'end_date',
    'invoiced_status',
    'notes',
  ];

  let clientId = existing.client_id;
  if (req.body.client_name) {
    const client = findOrCreateClient(req.body.client_name);
    clientId = client.id;
  }

  const updates = { ...existing };
  for (const f of fields) {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  }

  db.prepare(
    `UPDATE contracts SET
      client_id=?, sku=?, status=?, offshore_hours=?, offshore_rate=?, local_hours=?, local_rate=?,
      start_date=?, end_date=?, invoiced_status=?, notes=?, updated_at=datetime('now'), updated_by=?
     WHERE id=?`
  ).run(
    clientId,
    updates.sku,
    updates.status,
    updates.offshore_hours,
    updates.offshore_rate,
    updates.local_hours,
    updates.local_rate,
    updates.start_date,
    updates.end_date,
    updates.invoiced_status,
    updates.notes,
    userName,
    req.params.id
  );

  const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(clientId);
  logActivity('contract', req.params.id, 'update', `${userName} updated ${client.name} (${updates.sku})`, userName);

  const row = db
    .prepare(
      `SELECT c.*, cl.name AS client_name FROM contracts c JOIN clients cl ON cl.id = c.client_id WHERE c.id = ?`
    )
    .get(req.params.id);
  res.json(withContractDerived(row));
});

router.delete('/:id', (req, res) => {
  const existing = db
    .prepare(
      `SELECT c.*, cl.name as client_name FROM contracts c JOIN clients cl ON cl.id = c.client_id WHERE c.id = ?`
    )
    .get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Contract not found.' });

  const userName = req.user.name;
  db.prepare('DELETE FROM contracts WHERE id = ?').run(req.params.id);
  logActivity('contract', req.params.id, 'delete', `${userName} removed ${existing.client_name} (${existing.sku})`, userName);
  res.json({ ok: true });
});

module.exports = router;
