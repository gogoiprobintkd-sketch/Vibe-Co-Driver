// Finds mistakes that need a look at more than one line, such as a table without protection.
import path from 'node:path';
import { git, readText, shortPath } from './files.mjs';

// Is a secret settings file (.env) saved in Git, or about to be?
export function checkSecretFile(root, file) {
  const name = shortPath(root, file);
  if (/example|sample|template/i.test(path.basename(file))) return null;

  const isInGit = (git(root, 'ls-files', '--', name) ?? '').trim() !== '';
  if (isInGit) {
    const why = 'The secret settings file is saved in Git. Remove it and make new keys.';
    return { id: 'env-in-git', level: 'red', why };
  }
  const usesGit = git(root, 'rev-parse', '--show-toplevel') !== null;
  const isIgnored = git(root, 'check-ignore', name) !== null;
  if (usesGit && !isIgnored) {
    return { id: 'env-not-ignored', level: 'red', why: 'Add this file to .gitignore before you save a version.' };
  }
  return null;
}

// Does the code that hears "payment done" check who sent the message?
export function checkWebhook(name, text) {
  const isWebhook = /webhook/i.test(name) && /\.(m?[jt]s|py|php)$/.test(name);
  const checksSender = /signature|constructEvent|verify|hmac/i.test(text);
  if (!isWebhook || checksSender) return null;
  return { id: 'webhook-not-verified', level: 'red', why: 'Anyone could send a fake "payment done" message.' };
}

// Supabase shows tables to everyone unless row level security is on.
export function findOpenTables(root, files) {
  if (!usesSupabase(root, files)) return [];
  const databaseFiles = files.filter(file => /\.sql$/i.test(file));
  const protectedTables = findProtectedTables(databaseFiles);
  const found = [];
  for (const file of databaseFiles) {
    readText(file).split('\n').forEach((line, index) => {
      const match = line.match(/^\s*create\s+table\s+(?:if\s+not\s+exists\s+)?([\w."]+)/i);
      if (!match || protectedTables.has(tableName(match[1]))) return;
      const why = `Table "${tableName(match[1])}" has no row level security, so anyone may read or change it.`;
      found.push({ id: 'table-without-rules', level: 'red', file: shortPath(root, file), line: index + 1, why });
    });
  }
  return found;
}

function usesSupabase(root, files) {
  return files.some(file => {
    if (/supabase/i.test(shortPath(root, file))) return true;
    if (/\.sql$/i.test(file)) return /auth\.uid\(\)/.test(readText(file));
    return path.basename(file) === 'package.json' && /@supabase/.test(readText(file));
  });
}

function findProtectedTables(databaseFiles) {
  const switchedOn = /alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?([\w."]+)\s+enable\s+row\s+level\s+security/gi;
  const names = new Set();
  for (const file of databaseFiles) {
    for (const match of readText(file).matchAll(switchedOn)) names.add(tableName(match[1]));
  }
  return names;
}

// public."Orders" and orders are the same table.
function tableName(written) {
  return written.replace(/"/g, '').replace(/^public\./i, '').toLowerCase();
}

// If the app sends codes by SMS, is there any limit on how many?
export function findUnlimitedCodes(root, files) {
  const codeFiles = files.filter(file => /\.(m?[jt]sx?|py|php)$/.test(file));
  const sender = codeFiles.find(file => {
    return /(send|request|resend)[-_ ]?(otp|code|sms)/i.test(shortPath(root, file) + readText(file));
  });
  const hasLimit = codeFiles.some(file => /rate.?limit|throttle|too many/i.test(readText(file)));
  if (!sender || hasLimit) return [];
  const why = 'No limit found on sending codes. Strangers could run up your SMS bill.';
  return [{ id: 'no-send-limit', level: 'yellow', file: shortPath(root, sender), line: 0, why }];
}
