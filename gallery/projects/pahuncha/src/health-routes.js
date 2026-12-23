// A "Is it alive?" address for free monitoring services (for example an uptime checker that
// sends an email when this stops answering). It checks that the database still responds.
// It shows nothing private.

export function makeHealthRoutes({ database }) {
  function checkHealth() {
    database.prepare('SELECT 1').get();
    return { status: 200, body: { ok: true } };
  }

  return [{ method: 'GET', pattern: /^\/api\/health$/, who: 'anyone', handler: checkHealth }];
}
