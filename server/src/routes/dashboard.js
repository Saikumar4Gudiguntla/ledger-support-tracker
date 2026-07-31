const express = require('express');
const db = require('../db');
const { withContractDerived, withTrackerDerived, round2 } = require('../utils/calc');

const router = express.Router();

router.get('/summary', (req, res) => {
  const contracts = db
    .prepare(
      `SELECT c.*, cl.name AS client_name FROM contracts c JOIN clients cl ON cl.id = c.client_id`
    )
    .all()
    .map(withContractDerived);

  const signed = contracts.filter((c) => c.status === 'Signed');
  const estimates = contracts.filter((c) => c.status === 'Sent Estimates');
  const prospects = contracts.filter((c) => c.status === 'Prospect');

  const signedValue = round2(signed.reduce((s, c) => s + c.total_amount, 0));
  const estimatesValue = round2(estimates.reduce((s, c) => s + c.total_amount, 0));
  const proposedValue = round2(prospects.reduce((s, c) => s + c.total_amount, 0));

  const trackerRows = db
    .prepare(
      `SELECT t.*, c.status FROM tracker t JOIN contracts c ON c.id = t.contract_id WHERE c.status='Signed'`
    )
    .all()
    .map(withTrackerDerived);

  const totalBudgeted = round2(trackerRows.reduce((s, t) => s + t.budgeted_hours, 0));
  const totalActual = round2(trackerRows.reduce((s, t) => s + t.actual_hours, 0));
  const atRiskCount = trackerRows.filter((t) => t.health === 'at_risk').length;
  const overBudgetCount = trackerRows.filter((t) => t.health === 'over_budget').length;

  const renewalsDueSoon = signed.filter((c) => c.renewal_window === 'due_soon');
  const expired = signed.filter((c) => c.renewal_window === 'expired');

  const avgBlendedRate = signed.length
    ? round2(signed.reduce((s, c) => s + c.avg_rate, 0) / signed.length)
    : 0;

  res.json({
    counts: {
      signed: signed.length,
      estimates: estimates.length,
      prospects: prospects.length,
      atRisk: atRiskCount,
      overBudget: overBudgetCount,
    },
    value: {
      signedValue,
      estimatesValue,
      proposedValue,
      avgBlendedRate,
    },
    hours: {
      totalBudgeted,
      totalActual,
      totalBalance: round2(totalBudgeted - totalActual),
    },
    renewals: {
      dueSoon: renewalsDueSoon.map((c) => ({ id: c.id, client_name: c.client_name, sku: c.sku, end_date: c.end_date })),
      expired: expired.map((c) => ({ id: c.id, client_name: c.client_name, sku: c.sku, end_date: c.end_date })),
    },
  });
});

module.exports = router;
