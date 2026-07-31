import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import BlendBar from '../components/BlendBar.jsx';
import Modal from '../components/Modal.jsx';
import ContractForm from '../components/ContractForm.jsx';
import ClientDetailModal from '../components/ClientDetailModal.jsx';

function money(n) {
  return `$${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

export default function Contracts({
  defaultStatus = '',
  pageTitle = 'Contracts',
  pageSubtitle = 'Every prospect and signed client, with live rate math and connected records.',
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(defaultStatus);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null); // { mode: 'create' | 'edit', contract }
  const [selectedContractId, setSelectedContractId] = useState(null);
  const [error, setError] = useState('');

  // Keep filter synced if navigation tab changes
  useEffect(() => {
    setStatus(defaultStatus);
  }, [defaultStatus]);

  async function load() {
    setLoading(true);
    try {
      const params = {};
      if (status) params.status = status;
      if (search) params.search = search;
      const data = await api.contracts.list(params);
      setRows(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // Check if coming from Rate Calculator preset
    const presetOffshoreHours = searchParams.get('offshore_hours');
    const presetOffshoreRate = searchParams.get('offshore_rate');
    const presetLocalHours = searchParams.get('local_hours');
    const presetLocalRate = searchParams.get('local_rate');

    if (presetOffshoreHours || presetLocalHours) {
      setModal({
        mode: 'create',
        preset: {
          client_name: '',
          sku: 'BC',
          status: defaultStatus === 'Signed' ? 'Signed' : 'Prospect',
          offshore_hours: Number(presetOffshoreHours) || 0,
          offshore_rate: Number(presetOffshoreRate) || 50,
          local_hours: Number(presetLocalHours) || 0,
          local_rate: Number(presetLocalRate) || 125,
          invoiced_status: 'Not Invoiced',
        },
      });
      setSearchParams({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    load();
  }

  async function handleSave(payload) {
    if (modal.mode === 'create') {
      await api.contracts.create(payload);
    } else {
      await api.contracts.update(modal.contract.id, payload);
    }
    setModal(null);
    load();
  }

  async function handleDelete(row) {
    if (!confirm(`Remove ${row.client_name} (${row.sku})? This can't be undone.`)) return;
    await api.contracts.remove(row.id);
    load();
  }

  async function handleInvoicedStatusChange(row, newStatus) {
    try {
      await api.contracts.update(row.id, { invoiced_status: newStatus });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleExport() {
    const blob = await api.exportContractsCsv();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'contracts.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  // Calculate live summary stats for filtered contracts
  const summaryTotalHours = rows.reduce((s, r) => s + r.total_hours, 0);
  const summaryTotalValue = rows.reduce((s, r) => s + r.total_amount, 0);
  const summaryAvgRate = summaryTotalHours > 0 ? (summaryTotalValue / summaryTotalHours).toFixed(2) : '0.00';

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">{pageTitle}</h1>
          <p className="page-subtitle">{pageSubtitle}</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn" onClick={handleExport}>
            Export CSV
          </button>
          <button className="btn btn-primary" onClick={() => setModal({ mode: 'create' })}>
            + Add contract
          </button>
        </div>
      </div>

      {/* Connected Summary Toolbar Card */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 12,
          marginBottom: 16,
          background: 'var(--surface)',
          padding: '12px 16px',
          borderRadius: 'var(--radius)',
          border: '1px solid var(--line)',
        }}
      >
        <div>
          <div className="kpi-label" style={{ fontSize: 10 }}>Contracts Count</div>
          <div className="mono" style={{ fontSize: 18, fontWeight: 700 }}>{rows.length}</div>
        </div>
        <div>
          <div className="kpi-label" style={{ fontSize: 10 }}>Total Hours</div>
          <div className="mono" style={{ fontSize: 18, fontWeight: 700 }}>{summaryTotalHours}h</div>
        </div>
        <div>
          <div className="kpi-label" style={{ fontSize: 10 }}>Total Value</div>
          <div className="mono" style={{ fontSize: 18, fontWeight: 700 }}>{money(summaryTotalValue)}</div>
        </div>
        <div>
          <div className="kpi-label" style={{ fontSize: 10 }}>Blended Avg Rate</div>
          <div className="mono" style={{ fontSize: 18, fontWeight: 700, color: 'var(--teal-dark)' }}>
            ${summaryAvgRate}/hr
          </div>
        </div>
      </div>

      <form className="toolbar" onSubmit={handleSearchSubmit}>
        {!defaultStatus && (
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All categories</option>
            <option value="Signed">Signed (Green)</option>
            <option value="Sent Estimates">Sent Estimates (Blue)</option>
            <option value="Prospect">Not Signed (White)</option>
            <option value="Lost">Lost</option>
          </select>
        )}
        <input
          type="text"
          placeholder="Search client name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button className="btn btn-sm" type="submit">
          Search
        </button>
        <div className="spacer" />
        <span className="text-soft">{rows.length} contract(s)</span>
      </form>

      <div className="panel">
        <div className="table-wrap">
          {loading ? (
            <div className="empty-state">Loading...</div>
          ) : rows.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">No contracts found</div>
              Add a contract or adjust your search filter.
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Client</th>
                  <th>SKU</th>
                  {!defaultStatus && <th>Status</th>}
                  <th>Local / Offshore mix</th>
                  <th>Total hours</th>
                  <th>Total value</th>
                  <th>Avg rate</th>
                  <th>Term</th>
                  <th>Invoicing</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const rowClass =
                    r.status === 'Signed'
                      ? 'excel-row-signed'
                      : r.status === 'Sent Estimates'
                      ? 'excel-row-estimates'
                      : 'excel-row-prospect';
                  return (
                    <tr key={r.id} className={rowClass}>
                      <td>
                        <button
                          className="btn btn-ghost"
                          style={{ padding: 0, fontWeight: 700, textDecoration: 'underline', color: 'var(--teal-dark)' }}
                          onClick={() => setSelectedContractId(r.id)}
                          title="Click to view full client history & details"
                        >
                          {r.client_name}
                        </button>
                      </td>
                      <td>{r.sku}</td>
                      {!defaultStatus && (
                        <td>
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 600,
                              padding: '2px 8px',
                              borderRadius: 4,
                              background:
                                r.status === 'Signed'
                                  ? '#e2f0d9'
                                  : r.status === 'Sent Estimates'
                                  ? '#d9e1f2'
                                  : '#f2f2f2',
                              color:
                                r.status === 'Signed'
                                  ? '#385723'
                                  : r.status === 'Sent Estimates'
                                  ? '#2f5597'
                                  : '#595959',
                            }}
                          >
                            {r.status}
                          </span>
                        </td>
                      )}
                      <td>
                        <BlendBar localPct={r.local_pct} offshorePct={r.offshore_pct} />
                      </td>
                      <td className="mono">{r.total_hours}h</td>
                      <td className="mono">{money(r.total_amount)}</td>
                      <td className="mono">${r.avg_rate}/hr</td>
                      <td className="text-soft">
                        {r.start_date ? `${r.start_date} → ${r.end_date || '—'}` : '—'}
                      </td>
                      <td>
                        <select
                          style={{ fontSize: 12, padding: '2px 6px', borderRadius: 4, border: '1px solid var(--line)' }}
                          value={r.invoiced_status}
                          onChange={(e) => handleInvoicedStatusChange(r, e.target.value)}
                        >
                          <option value="Not Invoiced">Not Invoiced</option>
                          <option value="Partially Invoiced">Partially Invoiced</option>
                          <option value="Invoiced">Invoiced</option>
                        </select>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button className="btn btn-sm" onClick={() => setSelectedContractId(r.id)}>
                            View
                          </button>
                          <button className="btn btn-sm" onClick={() => setModal({ mode: 'edit', contract: r })}>
                            Edit
                          </button>
                          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(r)}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Edit / Create Contract Modal */}
      {modal && (
        <Modal
          title={modal.mode === 'create' ? 'Add contract' : `Edit ${modal.contract.client_name}`}
          onClose={() => setModal(null)}
        >
          <ContractForm
            initial={modal.mode === 'edit' ? modal.contract : modal.preset || null}
            onCancel={() => setModal(null)}
            onSave={handleSave}
          />
        </Modal>
      )}

      {/* Connected Client Details Drawer Modal */}
      {selectedContractId && (
        <ClientDetailModal
          contractId={selectedContractId}
          onClose={() => setSelectedContractId(null)}
          onEdit={(contractToEdit) => setModal({ mode: 'edit', contract: contractToEdit })}
        />
      )}

      {error && <div className="error-text">{error}</div>}
    </>
  );
}
