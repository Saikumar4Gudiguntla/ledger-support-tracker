const db = require('./db');

const SEED_USER = 'Import';

// Green colored in Excel = Signed
const SIGNED_CLIENTS = [
  'McCalla',
  'Resia',
  'Mandarich',
  'SilverFox',
  'Imagine',
  'Built at Dawn',
  'MS Benbow',
  'Surreal',
  'Gulf of America',
];

// Blue colored in Excel = Sent Estimates
const ESTIMATE_CLIENTS = [
  'McNeel',
  'Crazy Creek',
];

// White colored in Excel = Not Signed (Prospect): Beloved, GSI Diversified, Alsico

const contracts = [
  // client_name, sku, offshore_hours, offshore_rate, local_hours, local_rate, start_date, end_date, budgeted_hours (tracker)
  ['McCalla', 'BC', 250, 45, 0, 0, '2026-07-01', '2026-12-31', 250],
  ['Resia', 'BC', 120, 42, 0, 0, '2026-07-01', '2027-06-30', 120],
  ['Mandarich', 'BC', 110, 50, 45, 140, '2026-07-20', '2027-07-19', 160],
  ['SilverFox', 'BC', 15, 50, 10, 125, '2026-07-15', '2026-10-15', 25],
  ['Imagine', 'BC', 0, 0, 5, 140, '2026-07-01', '2026-12-31', 5],
  ['McNeel', 'BC', 52, 50, 36, 150, null, null, 88],
  ['Beloved', 'BC', 10, 50, 5, 120, null, null, 15],
  ['GSI Diversified', 'BC', 20, 50, 40, 125, null, null, 60],
  ['Built at Dawn', 'BC', 10, 50, 2, 125, null, null, 12],
  ['MS Benbow', 'Sales', 20, 50, 40, 150, null, null, 60],
  ['MS Benbow', 'BC', 50, 50, 40, 150, null, null, 90],
  ['Surreal', 'BC', 160, 45, 0, 0, '2026-06-01', '2027-05-31', 160],
  ['Gulf of America', 'Sales', 0, 0, 12, 166.667, null, null, 12],
  ['Crazy Creek', 'BC', 48, 50, 32, 125, null, null, 80],
  ['Alsico', 'BC', 0, 0, 0, 0, null, null, 0],
];

// Clear existing tables and re-seed clean
db.exec(`
  DELETE FROM activity_log;
  DELETE FROM tracker;
  DELETE FROM contracts;
  DELETE FROM clients;
`);

function findOrCreateClient(name) {
  const cleanName = name.trim();
  const existing = db.prepare('SELECT * FROM clients WHERE name = ?').get(cleanName);
  if (existing) return existing;
  const result = db.prepare('INSERT INTO clients (name) VALUES (?)').run(cleanName);
  return db.prepare('SELECT * FROM clients WHERE id = ?').get(result.lastInsertRowid);
}

let inserted = 0;
for (const row of contracts) {
  const [name, sku, offHours, offRate, locHours, locRate, start, end, budgeted] = row;
  const client = findOrCreateClient(name);

  let status = 'Prospect'; // White (Not Signed)
  if (SIGNED_CLIENTS.includes(client.name)) {
    status = 'Signed'; // Green
  } else if (ESTIMATE_CLIENTS.includes(client.name)) {
    status = 'Sent Estimates'; // Blue
  }

  const result = db
    .prepare(
      `INSERT INTO contracts
        (client_id, sku, status, offshore_hours, offshore_rate, local_hours, local_rate, start_date, end_date, invoiced_status, updated_by)
       VALUES (?,?,?,?,?,?,?,?,?, 'Not Invoiced', ?)`
    )
    .run(client.id, sku, status, offHours, offRate, locHours, locRate, start, end, SEED_USER);

  db.prepare(
    `INSERT INTO tracker (contract_id, budgeted_hours, actual_hours, updated_by) VALUES (?,?,0,?)`
  ).run(result.lastInsertRowid, budgeted, SEED_USER);

  db.prepare(
    `INSERT INTO activity_log (entity_type, entity_id, action, summary, user_name) VALUES (?,?,?,?,?)`
  ).run('contract', result.lastInsertRowid, 'create', `Imported ${name} (${sku}) as ${status}`, SEED_USER);

  inserted++;
}

console.log(`Clean seed complete. Inserted ${inserted} contract(s) matching Excel Green (Signed), Blue (Sent Estimates), and White (Not Signed).`);
