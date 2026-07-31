const db = require('./db');

const SEED_USER = 'Import';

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

const ESTIMATE_CLIENTS = [
  'McNeel',
  'Crazy Creek',
];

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

// Kill previous tracker/contract/client records cleanly
db.exec(`
  DELETE FROM activity_log;
  DELETE FROM tracker;
  DELETE FROM contracts;
  DELETE FROM clients;
`);

function escapeSql(str) {
  if (str === null || str === undefined) return 'NULL';
  if (typeof str === 'number') return String(str);
  return `'${String(str).replace(/'/g, "''")}'`;
}

// Build batch SQL statements to execute in 1 HTTP roundtrip
const sqlStatements = [];
const clientMap = {};
let clientIdCounter = 1;
let contractIdCounter = 1;

for (const row of contracts) {
  const [name, sku, offHours, offRate, locHours, locRate, start, end, budgeted] = row;
  const cleanName = name.trim();

  if (!clientMap[cleanName]) {
    clientMap[cleanName] = clientIdCounter++;
    sqlStatements.push(
      `INSERT INTO clients (id, name) VALUES (${clientMap[cleanName]}, ${escapeSql(cleanName)})`
    );
  }

  const clientId = clientMap[cleanName];
  let status = 'Prospect';
  if (SIGNED_CLIENTS.includes(cleanName)) {
    status = 'Signed';
  } else if (ESTIMATE_CLIENTS.includes(cleanName)) {
    status = 'Sent Estimates';
  }

  const contractId = contractIdCounter++;

  sqlStatements.push(
    `INSERT INTO contracts (id, client_id, sku, status, offshore_hours, offshore_rate, local_hours, local_rate, start_date, end_date, invoiced_status, updated_by) VALUES (${contractId}, ${clientId}, ${escapeSql(
      sku
    )}, ${escapeSql(status)}, ${offHours}, ${offRate}, ${locHours}, ${locRate}, ${escapeSql(start)}, ${escapeSql(
      end
    )}, 'Not Invoiced', ${escapeSql(SEED_USER)})`
  );

  sqlStatements.push(
    `INSERT INTO tracker (contract_id, budgeted_hours, actual_hours, updated_by) VALUES (${contractId}, ${budgeted}, 0, ${escapeSql(
      SEED_USER
    )})`
  );

  sqlStatements.push(
    `INSERT INTO activity_log (entity_type, entity_id, action, summary, user_name) VALUES ('contract', ${contractId}, 'create', ${escapeSql(
      `Imported ${cleanName} (${sku}) as ${status}`
    )}, ${escapeSql(SEED_USER)})`
  );
}

db.exec(sqlStatements.join(';\n'));

console.log(`Seed complete. Inserted ${contracts.length} contract(s).`);
