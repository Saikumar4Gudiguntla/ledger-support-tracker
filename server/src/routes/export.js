const express = require('express');
const db = require('../db');
const { withContractDerived } = require('../utils/calc');

const router = express.Router();

function toCsvValue(v) {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

router.get('/contracts.csv', (req, res) => {
  const rows = db
    .prepare(`SELECT c.*, cl.name AS client_name FROM contracts c JOIN clients cl ON cl.id = c.client_id ORDER BY cl.name`)
    .all()
    .map(withContractDerived);

  const headers = [
    'Client', 'SKU', 'Status', 'Offshore Hours', 'Offshore Rate', 'Offshore Subtotal',
    'Local Hours', 'Local Rate', 'Local Subtotal', 'Total Hours', 'Total Amount',
    'Avg Rate', 'Duration (Months)', 'From', 'To', 'Invoiced Status',
  ];
  const lines = [headers.join(',')];
  for (const r of rows) {
    lines.push(
      [
        r.client_name, r.sku, r.status, r.offshore_hours, r.offshore_rate, r.offshore_subtotal,
        r.local_hours, r.local_rate, r.local_subtotal, r.total_hours, r.total_amount,
        r.avg_rate, r.duration_months, r.start_date, r.end_date, r.invoiced_status,
      ].map(toCsvValue).join(',')
    );
  }

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="contracts.csv"');
  res.send(lines.join('\n'));
});

module.exports = router;
