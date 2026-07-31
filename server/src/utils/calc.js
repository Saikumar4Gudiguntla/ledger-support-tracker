// All derived numbers are computed here, on read, from the raw stored inputs.
// Nothing derived is ever persisted, so it can never drift out of sync with its inputs.

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function monthsBetween(startStr, endStr) {
  if (!startStr || !endStr) return null;
  const start = new Date(startStr);
  const end = new Date(endStr);
  if (isNaN(start) || isNaN(end)) return null;
  const months =
    (end.getFullYear() - start.getFullYear()) * 12 +
    (end.getMonth() - start.getMonth()) +
    (end.getDate() >= start.getDate() ? 0 : -1) +
    1;
  return Math.max(months, 0);
}

function withContractDerived(row) {
  const offshoreSubtotal = round2(row.offshore_hours * row.offshore_rate);
  const localSubtotal = round2(row.local_hours * row.local_rate);
  const totalHours = round2(row.offshore_hours + row.local_hours);
  const totalAmount = round2(offshoreSubtotal + localSubtotal);
  const avgRate = totalHours > 0 ? round2(totalAmount / totalHours) : 0;
  const offshorePct = totalHours > 0 ? round2((row.offshore_hours / totalHours) * 100) : 0;
  const localPct = totalHours > 0 ? round2(100 - offshorePct) : 0;
  const durationMonths = monthsBetween(row.start_date, row.end_date);

  let renewalWindow = null;
  if (row.end_date) {
    const end = new Date(row.end_date);
    const today = new Date();
    const daysLeft = Math.ceil((end - today) / (1000 * 60 * 60 * 24));
    if (!isNaN(daysLeft)) {
      if (daysLeft < 0) renewalWindow = 'expired';
      else if (daysLeft <= 30) renewalWindow = 'due_soon';
      else renewalWindow = 'ok';
    }
  }

  return {
    ...row,
    offshore_subtotal: offshoreSubtotal,
    local_subtotal: localSubtotal,
    total_hours: totalHours,
    total_amount: totalAmount,
    avg_rate: avgRate,
    offshore_pct: offshorePct,
    local_pct: localPct,
    duration_months: durationMonths,
    renewal_window: renewalWindow,
  };
}

function withTrackerDerived(row) {
  const balance = round2(row.budgeted_hours - row.actual_hours);
  const pctUsed = row.budgeted_hours > 0 ? round2((row.actual_hours / row.budgeted_hours) * 100) : 0;

  let health = 'on_track';
  if (row.budgeted_hours > 0) {
    if (pctUsed >= 100) health = 'over_budget';
    else if (pctUsed >= 85) health = 'at_risk';
  }

  return {
    ...row,
    balance,
    pct_used: pctUsed,
    health,
  };
}

module.exports = { round2, monthsBetween, withContractDerived, withTrackerDerived };
