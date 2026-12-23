/* Expenser — backups and the daily reminder to make one
   The reminder shows once a day, the first time the app is opened or comes back on screen,
   unless there is nothing to lose yet or a backup was already made that day.
   Its dates live outside the main data, so restoring or erasing data doesn't change them. */
'use strict';

const BACKUP_KEY = 'expenser.backup';
const backupLog = { shown: '', saved: '' }; // dates (YYYY-MM-DD): reminder last shown, backup last made
try { Object.assign(backupLog, JSON.parse(localStorage.getItem(BACKUP_KEY) || '{}')); } catch (_) {}
function logBackup(key) {
  backupLog[key] = todayISO();
  try { localStorage.setItem(BACKUP_KEY, JSON.stringify(backupLog)); } catch (_) {}
}

const hasDataToLose = () => [S.expenses, S.incomes, S.goals, S.loans].some((l) => l.length)
  || Number(S.settings.monthlyBudget) > 0 || Object.keys(S.monthBudgets).length > 0;
const backupDue = () => S.onboarded && hasDataToLose() && backupLog.shown !== todayISO() && backupLog.saved !== todayISO();

async function backUpData() {
  const json = JSON.stringify({ app: 'Expenser', exportedAt: new Date().toISOString(), ...S }, null, 2);
  const saved = await download(`expenser-backup-${todayISO()}.json`, json, 'application/json');
  if (!saved) return toast('Backup cancelled. Nothing was saved.', { icon: 'alert' });
  logBackup('saved');
  toast('Backup saved', { icon: 'download' });
  if (routeName() === 'more') render(); // refresh "Last backup"
}

function showBackupReminder(next) {
  logBackup('shown');
  let backingUp = false;
  const last = backupLog.saved ? `Your last backup was on ${fmtDate(backupLog.saved)}.` : 'You have not made a backup yet.';
  const s = openSheet({
    body: `<div class="confirm-body">
      <div class="bubble lg" style="--c:var(--brand)">${ic('shield', 24)}</div>
      <h3>Back up your data</h3>
      <p>Your records are kept on this device only. If it is lost or its browser data is cleared, they are gone. Save a backup file somewhere safe.</p>
      <p style="margin-top:12px"><b>${last}</b></p></div>`,
    foot: `<div class="btn-row"><button class="btn ghost" data-close type="button">Not today</button><button class="btn primary" type="button" data-backup>${ic('download', 18)}Back up now</button></div>`,
    onMount(sheet) { $('.sheet', sheet.el).setAttribute('aria-label', 'Daily backup reminder'); },
    onClose() { if (!backingUp) next?.(); },
  });
  $('[data-backup]', s.el).onclick = () => {
    backingUp = true;
    s.close();
    // Leave time to read the result before anything else opens.
    backUpData().finally(() => { if (next) setTimeout(next, 2200); });
  };
}

// What opens by itself when the app does: the backup reminder if it's due, then the sponsor sheet.
function launchSheets({ promo = true } = {}) {
  const next = promo ? promoOnLaunch : null;
  if (!backupDue()) { next?.(); return; }
  showPromoWhenClear(() => { if (backupDue()) showBackupReminder(next); else next?.(); }, 700);
}
