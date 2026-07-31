import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { getName, setName } from '../api';

const TEAM_MEMBERS = ['Saikumar', 'Sarah Jenkins', 'David Miller', 'Priya Shah'];

const LINKS = [
  { to: '/', label: 'Dashboard', icon: '◧', end: true },
  { to: '/signed', label: 'Signed', sub: 'Green (10 contracts)', icon: '🟢' },
  { to: '/estimates', label: 'Sent Estimates', sub: 'Blue (2 contracts)', icon: '🔵' },
  { to: '/proposed', label: 'Proposed / Not Signed', sub: 'White (3 contracts)', icon: '⚪' },
  { to: '/tracker', label: 'Hours Tracker', sub: 'For follow-ups', icon: '⏱️' },
  { to: '/contracts', label: 'All Contracts', sub: 'Combined master sheet', icon: '☰' },
  { to: '/calculator', label: 'Rate Calculator', sub: 'Blend math', icon: '÷' },
  { to: '/activity', label: 'Activity Log', sub: 'Audit history', icon: '◷' },
];

export default function Sidebar() {
  const [currentUser, setCurrentUser] = useState(getName());
  const [showUserPicker, setShowUserPicker] = useState(false);
  const [customInput, setCustomInput] = useState('');

  function handleSelectUser(name) {
    if (!name.trim()) return;
    setName(name.trim());
    setCurrentUser(name.trim());
    setShowUserPicker(false);
    window.location.reload();
  }

  const initials = currentUser
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="sidebar">
      <div className="brand">
        <span className="brand-mark" />
        Ledger
      </div>

      <div
        style={{
          margin: '0 4px 14px',
          padding: '8px 10px',
          background: 'rgba(255, 255, 255, 0.06)',
          borderRadius: 6,
          fontSize: 11,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          color: 'var(--sidebar-text)',
        }}
      >
        <span
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: 'var(--ok)',
            boxShadow: '0 0 6px var(--ok)',
          }}
        />
        <span>No Login Required · Single Host</span>
      </div>

      <div className="nav-group-label">Excel Sheets &amp; Categories</div>
      {LINKS.map((l) => (
        <NavLink
          key={l.to}
          to={l.to}
          end={l.end}
          className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2, padding: '7px 10px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%' }}>
            <span className="nav-icon">{l.icon}</span>
            <span style={{ fontWeight: 600, fontSize: 13 }}>{l.label}</span>
          </div>
          {l.sub && <span style={{ fontSize: 10, opacity: 0.65, marginLeft: 24 }}>{l.sub}</span>}
        </NavLink>
      ))}

      <div className="sidebar-footer" style={{ marginTop: 'auto', position: 'relative' }}>
        <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.05em', opacity: 0.6, marginBottom: 4 }}>
          Logging changes as:
        </div>

        <button
          type="button"
          onClick={() => setShowUserPicker(!showUserPicker)}
          className="user-chip"
          style={{
            width: '100%',
            background: showUserPicker ? '#262f2c' : 'transparent',
            border: '1px solid var(--sidebar-line)',
            borderRadius: 8,
            padding: '6px 8px',
            cursor: 'pointer',
            textAlign: 'left',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
          title="Click to switch your name chip for activity logging"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="user-avatar">{initials}</span>
            <span style={{ fontWeight: 600, fontSize: 13 }}>{currentUser}</span>
          </div>
          <span style={{ fontSize: 10, opacity: 0.6 }}>⚙️</span>
        </button>

        {showUserPicker && (
          <div
            style={{
              position: 'absolute',
              bottom: 50,
              left: 0,
              right: 0,
              background: '#262f2c',
              border: '1px solid var(--sidebar-line)',
              borderRadius: 8,
              padding: 10,
              zIndex: 100,
              boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 600, color: '#fff', marginBottom: 8 }}>
              Click your name chip:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 8 }}>
              {TEAM_MEMBERS.map((m) => (
                <button
                  key={m}
                  type="button"
                  style={{
                    textAlign: 'left',
                    padding: '6px 8px',
                    fontSize: 12,
                    borderRadius: 4,
                    border: 'none',
                    background: currentUser === m ? 'var(--teal)' : 'rgba(255,255,255,0.08)',
                    color: '#fff',
                    cursor: 'pointer',
                    fontWeight: currentUser === m ? 700 : 400,
                  }}
                  onClick={() => handleSelectUser(m)}
                >
                  {m} {currentUser === m ? '✓' : ''}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSelectUser(customInput);
              }}
              style={{ display: 'flex', gap: 4 }}
            >
              <input
                type="text"
                placeholder="Or enter custom name..."
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                style={{
                  flex: 1,
                  fontSize: 11,
                  padding: '4px 6px',
                  borderRadius: 4,
                  border: '1px solid #444',
                  background: '#111',
                  color: '#fff',
                }}
              />
              <button type="submit" className="btn btn-sm btn-primary" style={{ padding: '2px 8px', fontSize: 11 }}>
                Set
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
