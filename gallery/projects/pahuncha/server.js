// Starts Pahuncha. Run it with:  node server.js
// Settings come from the computer's environment: PORT, DATABASE_FILE, DEMO_DATA, SECURE_COOKIES.
// See .env.example for what each one means.

import { createServer } from 'node:http';
import { openDatabase } from './src/database.js';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { seedDemoDataIfEmpty } from './src/seed-demo-data.js';
import { removeExpiredSessions } from './src/sessions.js';
import { createRouter } from './src/router.js';
import { applySecurityHeaders, sendJson } from './src/http-helpers.js';
import { sendStaticFile } from './src/static-files.js';
import { makeAuthRoutes } from './src/auth-routes.js';
import { makeShopRoutes } from './src/shop-routes.js';
import { makeStaffRoutes } from './src/staff-routes.js';
import { makeRiderRoutes } from './src/rider-routes.js';
import { makeTrackRoutes } from './src/track-routes.js';
import { makeHealthRoutes } from './src/health-routes.js';
import { makeProblemReporter } from './src/problem-log.js';
import { startDailyBackups } from './src/backups.js';

const ONE_HOUR = 60 * 60 * 1000;

// PORT=0 is allowed: it means "pick any free port" (the test uses this).
function readPort() {
  const typedPort = Number(process.env.PORT);
  if (process.env.PORT && Number.isInteger(typedPort) && typedPort >= 0) {
    return typedPort;
  }
  return 3000;
}

function readSettings() {
  return {
    port: readPort(),
    databaseFile: process.env.DATABASE_FILE || 'data/pahuncha.db',
    // Practice data is on by default, but never when the host says it is a live site.
    useDemoData: (process.env.DEMO_DATA || 'on') === 'on' && process.env.NODE_ENV !== 'production',
    secureCookies: process.env.SECURE_COOKIES === 'on',
    // Turn on only when a hosting proxy sits in front of the app.
    trustProxy: process.env.TRUST_PROXY === 'on',
    // Daily backups are on unless switched off (the test switches them off).
    backupsOn: process.env.BACKUPS !== 'off',
  };
}

// The made-up passwords are printed once, and saved next to the database (which Git ignores).
function saveAndShowPracticeLogins(settings, practiceLogins) {
  const logins = practiceLogins.map((login) => `${login.role}: name "${login.username}", password "${login.password}"`);
  const loginsFile = join(dirname(settings.databaseFile), 'practice-logins.txt');
  writeFileSync(loginsFile, `${logins.join('\n')}\n`);
  console.log('Practice data added. Practice logins (also saved in ' + loginsFile + '):');
  for (const line of logins) {
    console.log(`  ${line}`);
  }
}

function buildApp(settings) {
  const dataFolder = dirname(settings.databaseFile);
  const reportProblem = makeProblemReporter(join(dataFolder, 'problems.log'));
  const database = openDatabase(settings.databaseFile);
  if (settings.useDemoData) {
    const practiceLogins = seedDemoDataIfEmpty(database);
    if (practiceLogins) {
      saveAndShowPracticeLogins(settings, practiceLogins);
    }
  }
  // The first backup is made after the practice data, so it is not an empty copy.
  if (settings.backupsOn) {
    startDailyBackups(database, join(dataFolder, 'backups'), reportProblem);
  }
  const dependencies = { database, settings };
  const routes = [
    ...makeAuthRoutes(dependencies),
    ...makeShopRoutes(dependencies),
    ...makeStaffRoutes(dependencies),
    ...makeRiderRoutes(dependencies),
    ...makeTrackRoutes(dependencies),
    ...makeHealthRoutes(dependencies),
  ];
  const handleApiRequest = createRouter({ database, routes, settings, reportProblem });
  return { database, handleApiRequest, reportProblem };
}

// The address part of the request, like "/shop". Returns null if the address is nonsense.
function readPathname(request) {
  try {
    return new URL(request.url, 'http://pahuncha.invalid').pathname;
  } catch {
    return null;
  }
}

function startServer() {
  const settings = readSettings();
  const { database, handleApiRequest, reportProblem } = buildApp(settings);
  // A crash is written to the log first. The host (or you) then starts the app again.
  process.on('uncaughtException', (error) => {
    reportProblem('Server crashed', error);
    process.exit(1);
  });
  process.on('unhandledRejection', (error) => reportProblem('Unhandled problem', error));

  const server = createServer(async (request, response) => {
    applySecurityHeaders(response);
    const pathname = readPathname(request);
    if (pathname === null) {
      sendJson(response, 400, { error: 'That address is not valid.' });
      return;
    }
    if (pathname.startsWith('/api/')) {
      await handleApiRequest(request, response, pathname);
      return;
    }
    const wasSent = request.method === 'GET' && (await sendStaticFile(response, pathname));
    if (!wasSent) {
      sendJson(response, 404, { error: 'Page not found.' });
    }
  });

  setInterval(() => removeExpiredSessions(database), ONE_HOUR).unref();
  server.listen(settings.port, () => {
    console.log(`Pahuncha is running on port ${server.address().port}`);
    console.log(`Open it: http://localhost:${server.address().port}`);
  });
}

startServer();
