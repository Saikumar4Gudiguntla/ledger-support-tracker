import { useEffect, useState } from 'react';
import { api } from '../api';

function timeAgo(dateStr) {
  const diffMs = Date.now() - new Date(dateStr + 'Z').getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function Activity() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterUser, setFilterUser] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.activity.list(150).then(setRows).finally(() => setLoading(false));
  }, []);

  const users = Array.from(new Set(rows.map((r) => r.user_name).filter(Boolean)));

  const filtered = rows.filter((r) => {
    if (filterUser && r.user_name !== filterUser) return false;
    if (search && !r.summary.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Activity Log</h1>
          <p className="page-subtitle">Every edit, hour logged, and change attributed to each team member.</p>
        </div>
      </div>

      <div className="toolbar" style={{ marginBottom: 16 }}>
        <select value={filterUser} onChange={(e) => setFilterUser(e.target.value)}>
          <option value="">All team members</option>
          {users.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Filter activity summary…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="spacer" />
        <span className="text-soft">{filtered.length} event(s)</span>
      </div>

      <div className="panel">
        {loading ? (
          <div className="empty-state">Loading activity log…</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">No activity matching your filter.</div>
        ) : (
          <div style={{ padding: '4px 0' }}>
            {filtered.map((r) => (
              <div
                key={r.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 18px',
                  borderBottom: '1px solid var(--line-soft)',
                }}
              >
                <div>
                  <span style={{ fontWeight: 600, fontSize: 13, display: 'inline-block', minWidth: 100, color: 'var(--teal-dark)' }}>
                    {r.user_name}
                  </span>
                  <span style={{ fontSize: 13.5 }}>{r.summary}</span>
                </div>
                <span className="text-soft mono" style={{ flexShrink: 0, marginLeft: 16, fontSize: 12 }}>
                  {timeAgo(r.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
