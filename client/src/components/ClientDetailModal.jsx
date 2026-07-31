import { useEffect, useState } from 'react';
import Modal from './Modal.jsx';
import StatusPill from './StatusPill.jsx';
import BlendBar from './BlendBar.jsx';
import { api } from '../api';

function money(n) {
  return `$${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function ClientDetailModal({ contractId, onClose, onEdit }) {
  const [contract, setContract] = useState(null);
  const [tracker, setTracker] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!contractId) return;
    setLoading(true);
    Promise.all([
      api.contracts.list(),
      api.tracker.list(true),
      api.activity.list(100),
    ])
      .then(([allContracts, allTracker, allActivity]) => {
        const target = allContracts.find((c) => c.id === Number(contractId));
        const trk = allTracker.find((t) => t.contract_id === Number(contractId));
        const act = allActivity.filter(
          (a) => a.entity_id === Number(contractId) || (target && a.summary.includes(target.client_name))
        );
        setContract(target);
        setTracker(trk);
        setActivities(act);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [contractId]);

  if (!contractId) return null;

  return (
    <Modal
      title={contract ? `${contract.client_name} (${contract.sku}) Details` : 'Contract Details'}
      onClose={onClose}
    >
      {loading ? (
        <div className="empty-state">Loading client data…</div>
      ) : error ? (
        <div className="error-text">{error}</div>
      ) : !contract ? (
        <div className="empty-state">Contract record not found.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Header Summary */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'var(--paper)',
              padding: '14px 16px',
              borderRadius: 'var(--radius)',
              border: '1px solid var(--line)',
            }}
          >
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, fontFamily: 'var(--font-display)' }}>
                {contract.client_name}
              </div>
              <div className="text-soft" style={{ fontSize: 12 }}>
                SKU: <span className="mono">{contract.sku}</span> · Term:{' '}
                {contract.start_date ? `${contract.start_date} to ${contract.end_date || '—'}` : 'Open ended'}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <StatusPill status={contract.status} />
              <div style={{ marginTop: 6, fontSize: 12, fontWeight: 600 }}>
                Invoicing: <span style={{ color: 'var(--teal-dark)' }}>{contract.invoiced_status}</span>
              </div>
            </div>
          </div>

          {/* Rates & Hours Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 12,
            }}
          >
            <div className="kpi-card" style={{ padding: 12 }}>
              <div className="kpi-label">Offshore Mix</div>
              <div className="kpi-value" style={{ fontSize: 20 }}>
                {contract.offshore_hours}h
              </div>
              <div className="kpi-sub">${contract.offshore_rate}/hr (${money(contract.offshore_subtotal)})</div>
            </div>

            <div className="kpi-card" style={{ padding: 12 }}>
              <div className="kpi-label">Local Mix</div>
              <div className="kpi-value" style={{ fontSize: 20 }}>
                {contract.local_hours}h
              </div>
              <div className="kpi-sub">${contract.local_rate}/hr (${money(contract.local_subtotal)})</div>
            </div>

            <div className="kpi-card" style={{ padding: 12, background: 'var(--teal-tint)' }}>
              <div className="kpi-label" style={{ color: 'var(--teal-dark)' }}>
                Blended Total
              </div>
              <div className="kpi-value" style={{ fontSize: 20, color: 'var(--teal-dark)' }}>
                ${contract.avg_rate}/hr
              </div>
              <div className="kpi-sub" style={{ color: 'var(--teal-dark)' }}>
                {contract.total_hours}h total ({money(contract.total_amount)})
              </div>
            </div>
          </div>

          {/* Rate Blend Visual */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, color: 'var(--ink-soft)' }}>
              Rate Blend Breakdown ({contract.local_pct}% Local / {contract.offshore_pct}% Offshore)
            </div>
            <BlendBar localPct={contract.local_pct} offshorePct={contract.offshore_pct} showLegend />
          </div>

          {/* Tracker Progress */}
          {tracker && (
            <div
              style={{
                background: 'var(--paper)',
                padding: 14,
                borderRadius: 'var(--radius)',
                border: '1px solid var(--line)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontWeight: 600 }}>Hours Logged</span>
                <span className="mono" style={{ fontSize: 13 }}>
                  <strong>{tracker.actual_hours}</strong> / {tracker.budgeted_hours} hrs ({tracker.pct_used}%)
                </span>
              </div>
              <div className="progress-track" style={{ height: 8 }}>
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.min(100, tracker.pct_used)}%`,
                    background:
                      tracker.health === 'over_budget'
                        ? 'var(--risk)'
                        : tracker.health === 'at_risk'
                        ? 'var(--caution)'
                        : 'var(--ok)',
                  }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 12 }} className="text-soft">
                <span>Remaining: <strong className="mono">{tracker.balance}h</strong></span>
                <StatusPill status={tracker.health} />
              </div>
            </div>
          )}

          {/* Notes */}
          {contract.notes && (
            <div style={{ background: 'var(--paper)', padding: 12, borderRadius: 8, fontSize: 13 }}>
              <strong>Notes:</strong> {contract.notes}
            </div>
          )}

          {/* Activity Log Audit Trail for this Contract */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, color: 'var(--ink-soft)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Activity History
            </div>
            {activities.length === 0 ? (
              <div className="text-soft" style={{ fontSize: 12 }}>No activity recorded for this contract.</div>
            ) : (
              <div style={{ maxHeight: 150, overflowY: 'auto', border: '1px solid var(--line-soft)', borderRadius: 8 }}>
                {activities.map((act) => (
                  <div
                    key={act.id}
                    style={{
                      padding: '8px 12px',
                      fontSize: 12,
                      borderBottom: '1px solid var(--line-soft)',
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>{act.summary}</span>
                    <span className="mono text-soft" style={{ marginLeft: 12 }}>{act.created_at}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Modal Footer Actions */}
          <div className="modal-footer" style={{ padding: '12px 0 0', borderTop: '1px solid var(--line-soft)' }}>
            <button className="btn btn-ghost" onClick={onClose}>
              Close
            </button>
            <button
              className="btn btn-primary"
              onClick={() => {
                onClose();
                if (onEdit) onEdit(contract);
              }}
            >
              Edit contract details
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
