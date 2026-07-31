import { useEffect, useState } from 'react';
import { api } from '../api';
import StatusPill from '../components/StatusPill.jsx';
import ClientDetailModal from '../components/ClientDetailModal.jsx';

export default function Tracker() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState({}); // contractId -> { budgeted_hours, actual_hours }
  const [savingId, setSavingId] = useState(null);
  const [selectedContractId, setSelectedContractId] = useState(null);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    try {
      const data = await api.tracker.list();
      setRows(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function startEdit(row) {
    setEditing((e) => ({ ...e, [row.contract_id]: { budgeted_hours: row.budgeted_hours, actual_hours: row.actual_hours } }));
  }

  function updateField(contractId, field, value) {
    setEditing((e) => ({ ...e, [contractId]: { ...e[contractId], [field]: value } }));
  }

  async function saveRow(contractId) {
    const payload = editing[contractId];
    setSavingId(contractId);
    try {
      await api.tracker.update(contractId, {
        budgeted_hours: Number(payload.budgeted_hours) || 0,
        actual_hours: Number(payload.actual_hours) || 0,
      });
      setEditing((e) => {
        const next = { ...e };
        delete next[contractId];
        return next;
      });
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingId(null);
    }
  }

  function cancelEdit(contractId) {
    setEditing((e) => {
      const next = { ...e };
      delete next[contractId];
      return next;
    });
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Hours Tracker</h1>
          <p className="page-subtitle">Budgeted vs. actual hours for every signed contract. Log hours as they're used by the team.</p>
        </div>
      </div>

      <div className="panel">
        <div className="table-wrap">
          {loading ? (
            <div className="empty-state">Loading…</div>
          ) : rows.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">No signed contracts yet</div>
              Sign a contract to start tracking its hour budget here.
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Client</th>
                  <th>SKU</th>
                  <th>Term</th>
                  <th>Budgeted hrs</th>
                  <th>Actual hrs</th>
                  <th>Balance</th>
                  <th>Progress</th>
                  <th>Health</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const isEditing = !!editing[r.contract_id];
                  const draft = editing[r.contract_id] || {};
                  const pct = Math.min(100, r.pct_used);
                  return (
                    <tr key={r.contract_id}>
                      <td>
                        <button
                          className="btn btn-ghost"
                          style={{ padding: 0, fontWeight: 700, textDecoration: 'underline', color: 'var(--teal-dark)' }}
                          onClick={() => setSelectedContractId(r.contract_id)}
                          title="Click to view full client history & details"
                        >
                          {r.client_name}
                        </button>
                      </td>
                      <td>{r.sku}</td>
                      <td className="text-soft">{r.start_date ? `${r.start_date} → ${r.end_date || '—'}` : '—'}</td>
                      <td className="mono">
                        {isEditing ? (
                          <input
                            type="number"
                            step="0.5"
                            style={{ width: 72 }}
                            value={draft.budgeted_hours}
                            onChange={(e) => updateField(r.contract_id, 'budgeted_hours', e.target.value)}
                          />
                        ) : (
                          r.budgeted_hours
                        )}
                      </td>
                      <td className="mono">
                        {isEditing ? (
                          <input
                            type="number"
                            step="0.5"
                            style={{ width: 72 }}
                            value={draft.actual_hours}
                            onChange={(e) => updateField(r.contract_id, 'actual_hours', e.target.value)}
                          />
                        ) : (
                          r.actual_hours
                        )}
                      </td>
                      <td className="mono">{r.balance}</td>
                      <td style={{ minWidth: 120 }}>
                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{
                              width: `${pct}%`,
                              background:
                                r.health === 'over_budget'
                                  ? 'var(--risk)'
                                  : r.health === 'at_risk'
                                  ? 'var(--caution)'
                                  : 'var(--ok)',
                            }}
                          />
                        </div>
                      </td>
                      <td>
                        <StatusPill status={r.health} />
                      </td>
                      <td>
                        {isEditing ? (
                          <div className="row-actions">
                            <button className="btn btn-sm btn-primary" disabled={savingId === r.contract_id} onClick={() => saveRow(r.contract_id)}>
                              Save
                            </button>
                            <button className="btn btn-sm btn-ghost" onClick={() => cancelEdit(r.contract_id)}>
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="row-actions">
                            <button className="btn btn-sm" onClick={() => setSelectedContractId(r.contract_id)}>
                              View
                            </button>
                            <button className="btn btn-sm btn-primary" onClick={() => startEdit(r)}>
                              Log hours
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {selectedContractId && (
        <ClientDetailModal
          contractId={selectedContractId}
          onClose={() => setSelectedContractId(null)}
        />
      )}

      {error && <div className="error-text">{error}</div>}
    </>
  );
}
