import { useState } from 'react';
import { getName, setName } from '../api';

export default function NameGate() {
  const [name, setLocalName] = useState(getName());
  const [editing, setEditing] = useState(!getName());

  function save() {
    setName(name.trim() || 'Team member');
    setEditing(false);
  }

  if (!editing) {
    return (
      <div className="user-chip" role="button" onClick={() => setEditing(true)} title="Click to change your name">
        <span className="user-avatar">
          {(getName() || 'T')
            .split(' ')
            .map((p) => p[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()}
        </span>
        {getName() || 'Team member'}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', gap: 6 }}>
      <input
        type="text"
        value={name}
        autoFocus
        placeholder="Your name"
        onChange={(e) => setLocalName(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && save()}
        style={{
          flex: 1,
          minWidth: 0,
          borderRadius: 6,
          border: '1px solid var(--sidebar-line)',
          background: '#252d2a',
          color: '#fff',
          padding: '6px 8px',
          fontSize: 12.5,
        }}
      />
      <button className="btn btn-sm btn-primary" onClick={save}>
        Set
      </button>
    </div>
  );
}
