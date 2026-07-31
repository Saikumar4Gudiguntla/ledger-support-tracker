import { useState } from 'react';

const SKUS = ['BC', 'Sales', 'ERP', 'Other'];
const STATUSES = ['Signed', 'Sent Estimates', 'Prospect', 'Lost'];
const INVOICED_STATUSES = ['Not Invoiced', 'Partially Invoiced', 'Invoiced'];

export default function ContractForm({ initial, onCancel, onSave }) {
  const [form, setForm] = useState(
    initial || {
      client_name: '',
      sku: 'BC',
      status: 'Prospect',
      offshore_hours: 0,
      offshore_rate: 50,
      local_hours: 0,
      local_rate: 125,
      start_date: '',
      end_date: '',
      invoiced_status: 'Not Invoiced',
      notes: '',
    }
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.client_name.trim()) {
      setError('Client name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        ...form,
        offshore_hours: Number(form.offshore_hours) || 0,
        offshore_rate: Number(form.offshore_rate) || 0,
        local_hours: Number(form.local_hours) || 0,
        local_rate: Number(form.local_rate) || 0,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
      });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  const totalHours = (Number(form.offshore_hours) || 0) + (Number(form.local_hours) || 0);
  const totalAmount =
    (Number(form.offshore_hours) || 0) * (Number(form.offshore_rate) || 0) +
    (Number(form.local_hours) || 0) * (Number(form.local_rate) || 0);
  const avgRate = totalHours > 0 ? (totalAmount / totalHours).toFixed(2) : '0.00';

  return (
    <form onSubmit={handleSubmit}>
      <div className="field-grid">
        <div className="field" style={{ gridColumn: '1 / -1' }}>
          <label>Client name</label>
          <input
            type="text"
            value={form.client_name}
            onChange={(e) => set('client_name', e.target.value)}
            placeholder="e.g. McCalla"
            autoFocus
          />
        </div>

        <div className="field">
          <label>SKU / Product line</label>
          <select value={form.sku} onChange={(e) => set('sku', e.target.value)}>
            {SKUS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Status</label>
          <select value={form.status} onChange={(e) => set('status', e.target.value)}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Offshore hours</label>
          <input
            className="mono"
            type="number"
            step="0.5"
            value={form.offshore_hours}
            onChange={(e) => set('offshore_hours', e.target.value)}
          />
        </div>
        <div className="field">
          <label>Offshore rate ($/hr)</label>
          <input
            className="mono"
            type="number"
            step="0.01"
            value={form.offshore_rate}
            onChange={(e) => set('offshore_rate', e.target.value)}
          />
        </div>

        <div className="field">
          <label>Local hours</label>
          <input
            className="mono"
            type="number"
            step="0.5"
            value={form.local_hours}
            onChange={(e) => set('local_hours', e.target.value)}
          />
        </div>
        <div className="field">
          <label>Local rate ($/hr)</label>
          <input
            className="mono"
            type="number"
            step="0.01"
            value={form.local_rate}
            onChange={(e) => set('local_rate', e.target.value)}
          />
        </div>

        <div className="field">
          <label>Start date</label>
          <input type="date" value={form.start_date || ''} onChange={(e) => set('start_date', e.target.value)} />
        </div>
        <div className="field">
          <label>End date</label>
          <input type="date" value={form.end_date || ''} onChange={(e) => set('end_date', e.target.value)} />
        </div>

        <div className="field">
          <label>Invoicing status</label>
          <select value={form.invoiced_status} onChange={(e) => set('invoiced_status', e.target.value)}>
            {INVOICED_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Live totals</label>
          <div className="field-hint mono">
            {totalHours}h · ${totalAmount.toFixed(2)} · avg ${avgRate}/hr
          </div>
        </div>

        <div className="field" style={{ gridColumn: '1 / -1' }}>
          <label>Notes</label>
          <textarea rows={2} value={form.notes || ''} onChange={(e) => set('notes', e.target.value)} />
        </div>
      </div>

      {error && (
        <div className="error-text" style={{ marginTop: 12 }}>
          {error}
        </div>
      )}

      <div className="modal-footer" style={{ padding: '18px 0 0', border: 'none' }}>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save contract'}
        </button>
      </div>
    </form>
  );
}
