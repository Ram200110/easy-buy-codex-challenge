const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createDailyBackup } = require('../features/automatic-backup');

test('automatic backup copies once per date without changing the source', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'easy-buy-backup-')); t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'db.json'), backupDir = path.join(root, 'backups'), content = '{"safe":true}';
  fs.writeFileSync(file, content); const logs = [], run = createDailyBackup({ file, backupDir, now: () => new Date('2026-12-16T08:00:00Z'), log: message => logs.push(message) });
  const first = run(); fs.writeFileSync(file, '{"safe":false}'); const second = run();
  assert.equal(path.basename(first), 'db-2026-12-16.json');
  assert.equal(first, second);
  assert.equal(fs.readFileSync(first, 'utf8'), content);
  assert.equal(fs.readFileSync(file, 'utf8'), '{"safe":false}');
  assert.equal(logs.length, 2);
  assert.match(logs[0], /backup created/);
  assert.match(logs[1], /already exists/);
});

test('automatic backup runs immediately and schedules hourly checks', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'easy-buy-schedule-')); t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'db.json'), backupDir = path.join(root, 'backups'); fs.writeFileSync(file, 'fixture');
  const logs = []; let tick, interval, unref = false;
  const backup = require('../features/automatic-backup').startAutomaticBackup({ file, backupDir, now: () => new Date('2026-12-16T08:00:00Z'), log: message => logs.push(message),
    setInterval: (fn, ms) => { tick = fn; interval = ms; return { unref: () => { unref = true; } }; } });
  assert.ok(fs.existsSync(path.join(backupDir, 'db-2026-12-16.json')));
  assert.equal(interval, 60 * 60 * 1000);
  assert.equal(unref, true);
  tick();
  assert.equal(logs.length, 2);
  assert.match(logs[1], /already exists/);
  assert.ok(backup.timer);
});

test('automatic backup keeps only the latest fourteen dated backups', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'easy-buy-retention-')); t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'db.json'), backupDir = path.join(root, 'backups'); fs.mkdirSync(backupDir); fs.writeFileSync(file, 'current');
  for (let day = 1; day <= 16; day++) fs.writeFileSync(path.join(backupDir, `db-2026-11-${String(day).padStart(2, '0')}.json`), `day ${day}`);
  createDailyBackup({ file, backupDir, now: () => new Date('2026-12-16T08:00:00Z'), log: () => {} })();
  const names = fs.readdirSync(backupDir).sort();
  assert.equal(names.length, 14);
  assert.ok(names.includes('db-2026-12-16.json'));
  assert.ok(!names.includes('db-2026-11-01.json'));
});
