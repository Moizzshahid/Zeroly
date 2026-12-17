// Remembers what you changed in the admin, so you can look back later. Never blocks the action itself.
export async function logAdmin(db, action, detail = '') {
  try {
    await db.from('admin_log').insert({ action, detail: String(detail).slice(0, 300) });
  } catch {
    /* the log is a bonus, never a blocker */
  }
}
