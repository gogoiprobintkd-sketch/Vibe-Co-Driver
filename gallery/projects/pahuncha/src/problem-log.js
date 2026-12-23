// Writes every unexpected problem to a log file (data/problems.log) and to the screen,
// so the owner can see what went wrong. Nothing secret is written: only the time, a short
// title and the error text.

import { appendFileSync } from 'node:fs';

export function makeProblemReporter(logFile) {
  return function reportProblem(title, error) {
    const errorText = error && error.stack ? error.stack : String(error);
    const line = `${new Date().toISOString()} ${title}: ${errorText}\n`;
    console.error(line);
    try {
      appendFileSync(logFile, line);
    } catch {
      // If even the log cannot be written, the screen message above is all we have.
    }
  };
}
