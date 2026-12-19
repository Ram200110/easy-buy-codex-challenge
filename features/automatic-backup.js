const fs = require('fs');
const path = require('path');

const dateStamp = date => date.toISOString().slice(0, 10);

function createDailyBackup({ file, backupDir, now = () => new Date(), log = console.log, keep = 14 }) {
  return () => {
    if (!fs.existsSync(file)) return null;
    fs.mkdirSync(backupDir, { recursive: true });
    const stamp = dateStamp(now()), target = path.join(backupDir, `db-${stamp}.json`);
    const created = !fs.existsSync(target);
    if (created) fs.copyFileSync(file, target);
    const backups = fs.readdirSync(backupDir).filter(name => /^db-\d{4}-\d{2}-\d{2}\.json$/.test(name)).sort().reverse();
    backups.slice(keep).forEach(name => fs.unlinkSync(path.join(backupDir, name)));
    log(created ? `Easy Buy data backup created: ${target}` : `Easy Buy data backup already exists for ${stamp}: ${target}`);
    return target;
  };
}

function startAutomaticBackup(options) {
  const run = createDailyBackup(options);
  try { run(); } catch (error) { options.log?.(`Easy Buy backup failed: ${error.message}`); }
  const schedule = options.setInterval || setInterval;
  const timer = schedule(() => { try { run(); } catch (error) { options.log?.(`Easy Buy backup failed: ${error.message}`); } }, 60 * 60 * 1000);
  timer.unref?.();
  return { run, timer };
}

function automaticBackup(app, ctx) {
  return startAutomaticBackup({ file: ctx.file, backupDir: path.join(path.dirname(ctx.file), 'backups') });
}

module.exports = automaticBackup;
module.exports.createDailyBackup = createDailyBackup;
module.exports.startAutomaticBackup = startAutomaticBackup;
