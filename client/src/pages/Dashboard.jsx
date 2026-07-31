import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import KpiCard from '../components/KpiCard.jsx';

function money(n) {
  return `$${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.dashboard.summary().then(setSummary).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="empty-state">{error}</div>;
  if (!summary) return <div className="empty-state">Loading workspace summary…</div>;

  const hoursPct = summary.hours.totalBudgeted
    ? Math.min(100, Math.round((summary.hours.totalActual / summary.hours.totalBudgeted) * 100))
    : 0;

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Excel sheet breakdown: Green (Signed), Blue (Sent Estimates), and White (Not Signed).</p>
        </div>
      </div>

      <div className="kpi-row" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div style={{ borderLeft: '4px solid #385723', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
          <KpiCard
            label="Signed (Green)"
            value={summary.counts.signed}
            sub={`${money(summary.value.signedValue)} total value`}
          />
        </div>

        <div style={{ borderLeft: '4px solid #2f5597', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
          <KpiCard
            label="Sent Estimates (Blue)"
            value={summary.counts.estimates}
            sub={`${money(summary.value.estimatesValue)} estimate value`}
          />
        </div>

        <div style={{ borderLeft: '4px solid #808080', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
          <KpiCard
            label="Not Signed (White)"
            value={summary.counts.prospects}
            sub={`${money(summary.value.proposedValue)} pipeline value`}
          />
        </div>

        <KpiCard
          label="Hours Used"
          value={`${hoursPct}%`}
          sub={`${summary.hours.totalActual} of ${summary.hours.totalBudgeted}h budgeted`}
        />
      </div>

      <div className="calc-grid section-gap">
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">Needs attention</div>
          </div>
          <div style={{ padding: '14px 18px' }}>
            {summary.counts.atRisk === 0 &&
            summary.counts.overBudget === 0 &&
            summary.renewals.dueSoon.length === 0 &&
            summary.renewals.expired.length === 0 ? (
              <p className="text-soft" style={{ margin: 0 }}>
                Nothing needs attention right now. Everything is on track.
              </p>
            ) : (
              <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
                {summary.counts.overBudget > 0 && (
                  <li>
                    <Link to="/tracker">{summary.counts.overBudget} contract(s) are over their budgeted hours</Link>
                  </li>
                )}
                {summary.counts.atRisk > 0 && (
                  <li>
                    <Link to="/tracker">{summary.counts.atRisk} contract(s) are approaching their hour budget</Link>
                  </li>
                )}
                {summary.renewals.expired.map((c) => (
                  <li key={`exp-${c.id}`}>
                    <Link to="/signed">{c.client_name} ({c.sku}) — contract end date has passed</Link>
                  </li>
                ))}
                {summary.renewals.dueSoon.map((c) => (
                  <li key={`due-${c.id}`}>
                    <Link to="/signed">{c.client_name} ({c.sku}) — renewal due by {c.end_date}</Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">Hours balance across signed contracts</div>
          </div>
          <div style={{ padding: '18px' }}>
            <div className="progress-track" style={{ height: 10, marginBottom: 10 }}>
              <div
                className="progress-fill"
                style={{
                  width: `${hoursPct}%`,
                  background: hoursPct >= 100 ? 'var(--risk)' : hoursPct >= 85 ? 'var(--caution)' : 'var(--ok)',
                }}
              />
            </div>
            <p className="text-soft" style={{ margin: 0 }}>
              <span className="mono">{summary.hours.totalActual}</span> hours logged of{' '}
              <span className="mono">{summary.hours.totalBudgeted}</span> budgeted across signed contracts —{' '}
              <span className="mono">{summary.hours.totalBalance}</span> hours remaining.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
