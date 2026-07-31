require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const dbUrl = process.env.DB_URL;
const dbAuthToken = process.env.DB_AUTH_TOKEN;

let db;

if (dbUrl && (dbUrl.startsWith('libsql://') || dbUrl.startsWith('http'))) {
  // Convert libsql:// host to https:// host
  const httpHost = dbUrl.replace(/^libsql:\/\//, 'https://').replace(/\/$/, '');
  const pipelineUrl = `${httpHost}/v2/pipeline`;

  function parseTursoValue(item) {
    if (!item || item.type === 'null') return null;
    if (item.type === 'integer' || item.type === 'float' || item.type === 'numeric') return Number(item.value);
    return item.value;
  }

  function formatTursoArg(arg) {
    if (arg === null || arg === undefined) return { type: 'null' };
    if (typeof arg === 'number') {
      return Number.isInteger(arg)
        ? { type: 'integer', value: String(arg) }
        : { type: 'float', value: Number(arg) };
    }
    return { type: 'text', value: String(arg) };
  }

  function executeTurso(sql, params = []) {
    const payload = JSON.stringify({
      requests: [
        {
          type: 'execute',
          stmt: {
            sql,
            args: params.map(formatTursoArg),
          },
        },
        { type: 'close' },
      ],
    });

    const out = execFileSync(
      'curl',
      [
        '-s',
        '-X',
        'POST',
        pipelineUrl,
        '-H',
        `Authorization: Bearer ${dbAuthToken}`,
        '-H',
        'Content-Type: application/json',
        '-d',
        payload,
      ],
      { encoding: 'utf8' }
    );

    const json = JSON.parse(out);
    const execRes = json?.results?.[0]?.response?.result;

    if (!execRes) {
      const err = json?.results?.[0]?.error || json?.error;
      throw new Error(`Turso Error: ${JSON.stringify(err || json)}`);
    }

    const cols = (execRes.cols || []).map((c) => c.name);
    const rows = (execRes.rows || []).map((row) => {
      const obj = {};
      cols.forEach((colName, idx) => {
        obj[colName] = parseTursoValue(row[idx]);
      });
      return obj;
    });

    const lastInsertRowid = execRes.last_insert_rowid ? Number(execRes.last_insert_rowid) : 0;
    const rowsAffected = execRes.affected_row_count ? Number(execRes.affected_row_count) : 0;

    return { rows, lastInsertRowid, rowsAffected };
  }

  function executeTursoMultiple(sql) {
    const stmts = sql
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const requests = stmts.map((s) => ({
      type: 'execute',
      stmt: { sql: s },
    }));
    requests.push({ type: 'close' });

    const payload = JSON.stringify({ requests });

    const out = execFileSync(
      'curl',
      [
        '-s',
        '-X',
        'POST',
        pipelineUrl,
        '-H',
        `Authorization: Bearer ${dbAuthToken}`,
        '-H',
        'Content-Type: application/json',
        '-d',
        payload,
      ],
      { encoding: 'utf8' }
    );

    const json = JSON.parse(out);
    return json;
  }

  db = {
    exec(sql) {
      executeTursoMultiple(sql);
    },
    prepare(sql) {
      return {
        all(...params) {
          const res = executeTurso(sql, params);
          return res.rows;
        },
        get(...params) {
          const res = executeTurso(sql, params);
          return res.rows[0];
        },
        run(...params) {
          const res = executeTurso(sql, params);
          return { lastInsertRowid: res.lastInsertRowid, changes: res.rowsAffected };
        },
      };
    },
  };
} else {
  // Local SQLite File Connection (better-sqlite3)
  const Database = require('better-sqlite3');
  const dbPath = process.env.DB_PATH || './data/tracker.db';
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
}

// Ensure schema exists
db.exec(`
CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contracts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  sku TEXT NOT NULL DEFAULT 'BC',
  status TEXT NOT NULL DEFAULT 'Prospect',
  offshore_hours REAL NOT NULL DEFAULT 0,
  offshore_rate REAL NOT NULL DEFAULT 0,
  local_hours REAL NOT NULL DEFAULT 0,
  local_rate REAL NOT NULL DEFAULT 0,
  start_date TEXT,
  end_date TEXT,
  invoiced_status TEXT NOT NULL DEFAULT 'Not Invoiced' CHECK (invoiced_status IN ('Not Invoiced','Partially Invoiced','Invoiced')),
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_by TEXT
);

CREATE TABLE IF NOT EXISTS tracker (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_id INTEGER NOT NULL UNIQUE REFERENCES contracts(id) ON DELETE CASCADE,
  budgeted_hours REAL NOT NULL DEFAULT 0,
  actual_hours REAL NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_by TEXT
);

CREATE TABLE IF NOT EXISTS activity_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type TEXT NOT NULL,
  entity_id INTEGER,
  action TEXT NOT NULL,
  summary TEXT NOT NULL,
  user_name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

module.exports = db;
